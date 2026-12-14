// One URL like a Supabase project: /rest/v1 → PostgREST, /auth/v1 → Auth. LOCAL testing only.
import http from "node:http";
const routes = [
  ["/rest/v1", Number(process.env.PGRST_PORT ?? 54331)],
  ["/auth/v1", Number(process.env.AUTH_PORT ?? 54332)],
];
http
  .createServer((req, res) => {
    const route = routes.find(([prefix]) => req.url.startsWith(prefix));
    if (!route) return res.writeHead(404).end();
    const upstream = http.request(
      {
        host: "127.0.0.1",
        port: route[1],
        path: req.url.slice(route[0].length) || "/",
        method: req.method,
        headers: req.headers,
      },
      (up) => {
        res.writeHead(up.statusCode ?? 502, up.headers);
        up.pipe(res);
      },
    );
    upstream.on("error", () => res.writeHead(502).end());
    req.pipe(upstream);
  })
  .listen(Number(process.env.STACK_PORT ?? 54321), "127.0.0.1");
