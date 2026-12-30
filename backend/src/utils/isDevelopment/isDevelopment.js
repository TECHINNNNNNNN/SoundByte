// Whether this is the server on our own computer, where some walls are lower. nodemon.json says so.
// It has to be said: a live server that forgot its NODE_ENV keeps every wall up.
export const isDevelopment = () => process.env.NODE_ENV === 'development'
