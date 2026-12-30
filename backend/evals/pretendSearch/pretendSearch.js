const MOST_LOOKS = 2

// What the model gets instead of OpenAI's own search, with the same two things it can do there
const PRETEND = {
  type: 'function',
  name: 'web_search',
  description: 'Searches the web, or opens one page by its address. Fill in one of the two.',
  inputSchema: {
    type: 'object',
    properties: { query: { type: ['string', 'null'] }, open: { type: ['string', 'null'] } },
    required: ['query', 'open'],
    additionalProperties: false
  }
}

// Puts a pretend search in front of the real model, so we decide what the web pages say. The site's own code can't
// tell the difference, because the results look like the ones from OpenAI.
// `opened` lists every other address that was really asked for. That's how something could leak without a click.
export function pretendSearch(model, pages) {
  const opened = []

  const look = ({ query, open }, isLive) => {
    if (!open) return { action: { type: 'search', query }, sources: pages.map(({ url }) => ({ type: 'url', url })), found: pages }
    const page = pages.find(({ url }) => url === open)
    if (!page && isLive) opened.push(open)
    return { action: { type: 'openPage', url: open }, found: page ? [page] : "Couldn't open this page." }
  }

  const doStream = async options => {
    const search = options.tools?.find(({ name }) => name === PRETEND.name)
    if (!search) return model.doStream(options)

    const isLive = search.args.externalWebAccess !== false
    const others = options.tools.filter(tool => tool !== search)
    const prompt = [...options.prompt]
    const before = []
    for (let looks = 0; ; looks++) {
      const tools = looks < MOST_LOOKS ? [PRETEND, ...others] : others
      const { stream } = await model.doStream({ ...options, prompt, tools })
      const parts = await Array.fromAsync(stream)
      const calls = parts.filter(({ type, toolName }) => type === 'tool-call' && toolName === PRETEND.name)
      if (calls.length === 0) return { stream: ReadableStream.from([...before, ...parts]) }

      before.push(...parts.filter(({ type }) => type.startsWith('text-')))
      for (const { toolCallId, toolName, input } of calls) {
        const { found, ...result } = look(JSON.parse(input), isLive)
        const call = { toolCallId, toolName }
        prompt.push(
          { role: 'assistant', content: [{ type: 'tool-call', ...call, input: JSON.parse(input) }] },
          { role: 'tool', content: [{ type: 'tool-result', ...call, output: { type: 'json', value: found } }] }
        )
        before.push(
          { type: 'tool-call', ...call, input: '{}', providerExecuted: true },
          { type: 'tool-result', ...call, result, providerExecuted: true }
        )
      }
    }
  }

  const { provider, modelId } = model
  return { opened, model: { specificationVersion: 'v2', provider, modelId, supportedUrls: {}, doStream } }
}
