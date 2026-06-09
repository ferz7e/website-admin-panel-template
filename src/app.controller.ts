import { Controller, Get, Header } from "@nestjs/common";

@Controller()
export class AppController {
  @Get("health")
  getHealth() {
    return {
      status: "ok",
      app: "web-institucional-adm-panel-template",
      timestamp: new Date().toISOString(),
    };
  }

  @Get("robots.txt")
  @Header("Content-Type", "text/plain; charset=utf-8")
  getRobots() {
    const siteUrl = getPublicSiteUrl();

    return [
      "User-agent: *",
      "Allow: /",
      `Sitemap: ${siteUrl}/sitemap.xml`,
      "",
    ].join("\n");
  }

  @Get("sitemap.xml")
  @Header("Content-Type", "application/xml; charset=utf-8")
  getSitemap() {
    const siteUrl = getPublicSiteUrl();
    const now = new Date().toISOString();
    const urls = ["", "/contact"];

    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map(
        (path) =>
          `  <url><loc>${siteUrl}${path}</loc><lastmod>${now}</lastmod></url>`,
      ),
      "</urlset>",
      "",
    ].join("\n");
  }
}

function getPublicSiteUrl() {
  return (process.env.PUBLIC_SITE_URL ?? "http://localhost:5173").replace(
    /\/$/,
    "",
  );
}
