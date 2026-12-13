'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const DB_DIR = path.resolve('db');
const DB_FILE = path.join(DB_DIR, 'expense.json');

const formPage = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Add expense</title>
  </head>
  <body>
    <h1>Add expense</h1>
    <form action="/add-expense" method="POST">
      <label>Date: <input type="date" name="date" required></label><br>
      <label>Title: <input type="text" name="title" required></label><br>
      <label>Amount: <input type="number" name="amount" step="0.01" required></label><br>
      <button type="submit">Save</button>
    </form>
  </body>
  </html>`;

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function resultPage(expenses) {
  const json = escapeHtml(JSON.stringify(expenses, null, 2));

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Expense saved</title>
</head>
<body>
  <h1>Expense saved</h1>
  <pre>${json}</pre>
  <a href="/">Add another</a>
</body>
</html>`;
}

function parseBody(body, contentType = '') {
  if (contentType.includes('application/json')) {
    return JSON.parse(body);
  }

  return Object.fromEntries(new URLSearchParams(body));
}

function createServer() {
  return http.createServer((req, res) => {
    const { pathname } = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === 'GET' && pathname === '/') {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(formPage);

      return;
    }

    if (req.method === 'POST' && pathname === '/add-expense') {
      const chunks = [];

      req.on('data', (chunk) => {
        chunks.push(chunk);
      });

      req.on('end', () => {
        const contentType = req.headers['content-type'];
        let expense;

        try {
          expense = parseBody(Buffer.concat(chunks).toString(), contentType);
        } catch {
          res.statusCode = 400;
          res.end('Invalid request body');

          return;
        }

        const { date, title, amount } = expense;

        if (!date || !title || !amount) {
          res.statusCode = 400;
          res.end('Full data is required: date, title and amount');

          return;
        }

        fs.mkdirSync(DB_DIR, { recursive: true });
        fs.writeFileSync(DB_FILE, JSON.stringify(expense, null, 2));

        res.statusCode = 200;

        if (contentType && contentType.includes('application/json')) {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(expense));

          return;
        }

        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(resultPage(expense));
      });

      return;
    }

    res.statusCode = 404;
    res.end('Not Found');
  });
}

module.exports = {
  createServer,
};
