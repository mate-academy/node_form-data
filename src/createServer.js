'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const querystring = require('querystring');

const dataPath = path.join(__dirname, '../db/expense.json');

function createServer() {
  return http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });

      res.end(`<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Add an expense</title></head>
<body>
  <h1>Add an expense</h1>
  <form action="/add-expense" method="post">
    <label>Date <input type="date" name="date" required></label>
    <label>Title <input type="text" name="title" required></label>
    <label>Amount <input type="number" name="amount" step="any" required></label>
    <button type="submit">Save expense</button>
  </form>
</body>
</html>`);

      return;
    }

    if (req.method !== 'POST' || req.url !== '/add-expense') {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');

      return;
    }

    let body = '';

    req.setEncoding('utf8');

    req.on('data', (chunk) => {
      body += chunk;
    });

    req.on('end', () => {
      let data;

      try {
        data =
          (req.headers['content-type'] || '').split(';')[0].trim() ===
          'application/json'
            ? JSON.parse(body)
            : querystring.parse(body);
      } catch (error) {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Invalid request body');

        return;
      }

      if (
        !data ||
        !['date', 'title', 'amount'].every(
          (field) => typeof data[field] === 'string' && data[field].trim(),
        )
      ) {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Date, title and amount are required');

        return;
      }

      const expense = {
        date: data.date,
        title: data.title,
        amount: data.amount,
      };
      const json = JSON.stringify(expense, null, 2);

      fs.writeFile(dataPath, json, (error) => {
        if (error) {
          res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Could not save expense');

          return;
        }

        const escaped = json
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');

        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });

        res.end(
          `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Expense saved</title></head><body><h1>Expense saved</h1><pre>${escaped}</pre><a href="/">Add another expense</a></body></html>`,
        );
      });
    });
  });
}

module.exports = {
  createServer,
};
