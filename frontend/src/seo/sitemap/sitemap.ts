// The list of our pages that search engines ask for.
export const sitemap = (site: string, paths: string[]) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `  <url><loc>https://${site}${path}</loc></url>`).join('\n')}
</urlset>
`
