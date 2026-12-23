// cPanel "Setup Node.js App" — Application startup file: app.js
// লোকালেও চলবে: node app.js  (আগে npm run build করতে হবে)
const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");

const port = parseInt(process.env.PORT || "3000", 10);
const app = next({ dev: process.env.NODE_ENV !== "production" });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => {
    handle(req, res, parse(req.url, true));
  }).listen(port, () => {
    console.log(`DiaTrust ready on port ${port}`);
  });
});
