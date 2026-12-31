# Patongko

Formerly SoundByte.

Pick a topic and get a short podcast about it, with two hosts, in your inbox every day, week or month.

**Live:** [patongko.app](https://patongko.app)

![The landing page: a bored cat in old headphones next to a radio you can switch on](docs/screenshots/landing.jpg)

I learn best by listening, but news comes as articles that pile up faster than I can read them. So I built this alone, frontend to deployment, in the second half of 2025. My own daily show has 304 episodes so far (December 2026).

## What it does

**Shows.** Choose a topic, a length (2, 5 or 10 minutes), English or Thai, and a mood: the news, two old friends telling a story, or a spicy one with rude words. New episodes arrive by email.

**Ask me anything.** A chat that searches the web, links its sources, and can turn an answer into a podcast.

![The table: a red telephone, three handwritten bills, a teapot that says "Ask me anything" and an order book](docs/screenshots/table.jpg)

| | | |
|---|---|---|
| ![One show's paper, with its newest episode](docs/screenshots/show.jpg) | ![The paper for ordering a new show](docs/screenshots/order.jpg) | ![A chat on paper, with a news answer and an audio clip](docs/screenshots/chat.jpg) |
| Listen to a show or change it | Order a new one | Ask about the news |

The shows in these pictures are examples.

## How an episode is made

```mermaid
flowchart LR
    A[Research<br/>Gemini + Google Search] --> B[Script<br/>Gemini]
    B --> C[Fact check<br/>Gemini]
    C --> D[Two voices<br/>Gemini TTS]
    D --> E[Storage<br/>S3 + PostgreSQL]
    E --> F[Email<br/>Resend]
```

Research without sources is never used. The fact check compares the script with the research and rewrites lines that go too far. It helps, but it isn't proof: in a small test on two stories, one of them also used to tune it, it caught 7 of 12 such lines.

If a step before the email fails, the run stops and costs the user nothing. The second try comes 15 minutes later, usually before the episode is even due. Later ones come an hour apart, and once an episode would be more than two hours late, it's skipped until the next one.

## Decisions

**Railway for the API, Vercel for the site.** Making an episode takes longer than a serverless function may run, and the scheduler needs a process that's always on.

**A timer instead of a check every minute.** The database bills for the time it's awake. The server asks once when the next episode is due and lets it sleep until then.

**Made early, sent on time.** Many people can want their episode at 9:00, and Google allows only so many recordings a minute. So the server starts making an episode half an hour before it's due and saves it. Only the email waits for the right minute.

**One server, on purpose.** One is enough for the people I have. To learn what a second one needs, I built it on the [`two-servers`](../../tree/two-servers) branch, with Redis and a load balancer. In a local test with real PostgreSQL and pretend AI, 200 shows due at the same minute were each made exactly once.

**One model for the chat.** Two models used to pass notes, which was slow and lost the sources. Now one searches and writes. I tested 10 questions, three times each: the first words of a news answer came after 2.4 seconds (median) instead of 14.

**Answers stream over a normal HTTP response.** A chat is one question and one answer, so it doesn't need a WebSocket. If the connection drops, the server still finishes the answer and saves it.

**A monthly budget.** Every model call costs money. The free budget belongs to an inbox and not to an account, so a second account doesn't get another one. Tokens for scheduled episodes are set aside first, so chatting can't use them up. Everything is paid for before the work starts, in one database update, so a hundred requests at the same moment can't spend the same tokens. When we fail, you get them back.

**Stripe events only say "look again".** They can arrive twice or in the wrong order, so the server handles each one once and asks Stripe for the plan's current status.

## Stack

| | |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Express 5, Prisma, PostgreSQL |
| AI | Gemini (research, scripts, voices), GPT-6 Luna through the Vercel AI SDK (chat) |
| Services | AWS S3, Resend, Stripe, Google and GitHub login |
| Hosting | Vercel, Railway |

## Run it locally

You need Node 22.18 or newer, a PostgreSQL database, and keys for OpenAI, Google AI Studio, AWS S3, Resend and Stripe.

```bash
git clone https://github.com/TECHINNNNNNNN/Patongko.git

cd Patongko/backend
npm install
cp .env.example .env      # then fill in your keys
npx prisma migrate dev
npm run dev               # API on http://localhost:3000

cd ../frontend
npm install
cp .env.example .env      # set VITE_API_URL=http://localhost:3000/api
npm run dev               # app on http://localhost:5173
```

Run `npm test` in either folder. The tests cover small functions. The pages, and the whole path from sign-up to the first email, have no automated tests yet.

The Street hosts use voices from my own Google project. With your own key, design a pair and put their names in `showStyles.js`.

## Credits

Handwriting in the account book and on the price board: letters from the [CSAFE Handwriting Database](https://doi.org/10.25380/iastate.10062203.v2) by Amy Crawford, Anyesha Ray, Alicia Carriquiry, James Kruse and Marc Peterson, Iowa State University, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). I cut them out, made new words and changed the colours.

Handwriting on the table: [Charm](https://github.com/cadsondemak/charm) by Cadson Demak, SIL Open Font License.

## About

Techin Chompooborisuth (Boom), final-year Information and Communication Engineering student at Chulalongkorn University. [techinboom.com](https://techinboom.com) · [LinkedIn](https://www.linkedin.com/in/techin-chompooborisuth-396b19268)
