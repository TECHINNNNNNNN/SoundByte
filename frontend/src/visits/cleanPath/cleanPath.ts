// What a counter may know about the page someone is on. A path has no "?token=" in it, and here it also loses
// the number of a show or a chat.
export const cleanPath = (pathname: string) => pathname.replace(/^(\/digest|\/playground\/chat)\/[^/]+/, '$1/one')
