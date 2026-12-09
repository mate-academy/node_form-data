'use strict';

const http = require('http');
const path = require('path');
const fs = require('fs');
const querystring = require('querystring');

function createServer() {
  const dataPath = path.resolve(__dirname, '../db/expense.json');

  return http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html' });

      res.end(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Expense Tracker</title>
          </head>
        <body>
          <h1>Expense Tracker</h1>
          <form action="/add-expense" method="post">
            <label for="date">Date:</label>
            <input type="date" id="date" name="date" required>
            <br>
            <label for="title">Title:</label>
            <input type="text" id="title" name="title" required>
            <br>
            <label for="amount">Amount:</label>
            <input type="number" id="amount" name="amount" required>
            <br>
            <button type="submit">Add Expense</button>
          </form>
        </body>
      </html>`);

      return;
    }

    if (req.method === 'POST' && req.url === '/add-expense') {
      let body = '';

      req.on('data', (chunk) => {
        body += chunk;
      });

      req.on('end', () => {
        const expense = req.headers['content-type']?.includes(
          'application/json',
        )
          ? JSON.parse(body)
          : querystring.parse(body);

        const { date, title, amount } = expense;

        if (!date || !title || !amount) {
          res.writeHead(400, { 'Content-Type': 'text/plain' });
          res.end('date, title, and amount are required');

          return;
        }

        const normalizedExpense = { date, title, amount };

        const normalizedExpenseString = JSON.stringify(
          normalizedExpense,
          null,
          2,
        );

        fs.writeFileSync(dataPath, normalizedExpenseString, 'utf-8');

        res.writeHead(200, { 'Content-Type': 'text/html' });

        res.end(`
          <!doctype html>
          <html>
            <body>
              <pre>${normalizedExpenseString}</pre>
            </body>
          </html>
          `);
      });
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
    }
  });
}

module.exports = {
  createServer,
};
