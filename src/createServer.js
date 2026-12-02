'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'db', 'expense.json');

const HTML_FORM = `
<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8">
    <title>Expense form</title>
  </head>
  <body>
    <form method="POST" action="/add-expense">
      <input type="date" name="date" required>
      <input type="text" name="title" required>
      <input type="number" name="amount" required>
      <button type="submit">Add expense</button>
    </form>
  </body>
</html>`;

function createServer() {
  const server = http.createServer((req, res) => {
    const pathname = req.url.split('?')[0];

    if (pathname === '/') {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html');
      res.end(HTML_FORM);

      return;
    }

    if (pathname === '/add-expense' && req.method === 'POST') {
      let body = '';

      req.on('data', (chunk) => {
        body += chunk;
      });

      req.on('end', () => {
        const contentType = req.headers['content-type'];
        const isJson = contentType?.includes('application/json');

        const data = isJson
          ? JSON.parse(body)
          : Object.fromEntries(new URLSearchParams(body));

        const { date, title, amount } = data;

        if (!date || !title || !amount) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'text/plain');
          res.end('All fields are required');

          return;
        }

        const expense = { date, title, amount };
        const formattedJson = JSON.stringify(expense, null, 2);

        fs.writeFile(DB_PATH, formattedJson, (error) => {
          if (error) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'text/plain');
            res.end('Failed to save expense');

            return;
          }

          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html');

          res.end(`
                  <!DOCTYPE html>
                    <html>
                      <head>
                        <meta charset="UTF-8">
                        <title>Expense saved</title>
                      </head>
                      <body>
                        <pre>${formattedJson}</pre>
                      </body>
                    </html>`);
        });
      });

      return;
    }

    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain');
    res.end('Not found');
  });

  return server;
}

module.exports = {
  createServer,
};
