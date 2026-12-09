'use strict';

const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const JSON_TYPE = 'application/json';
const DB_PATH = path.resolve(__dirname, '../db');
const EXPENSE_PATH = path.join(DB_PATH, 'expense.json');

function createServer() {
  const server = http.createServer((req, res) => {
    const chunks = [];
    const contentType = req.headers['content-type'];

    switch (req.method) {
      case 'GET':
        if (req.url !== '/') {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('Not Found');

          return;
        }

        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });

        res.end(`
          <form action="/add-expense" method="POST">
            <div style="margin-bottom: 1rem;">
              <label for="date">Date</label><br>
              <input type="date" id="date" name="date" placeholder="Date" required>
            </div>
            <div style="margin-bottom: 1rem;">
              <label for="title">Title</label><br>
              <input type="text" id="title" name="title" placeholder="Title" required>
            </div>
            <div style="margin-bottom: 1rem;">
              <label for="amount">Amount</label><br>
              <input type="number" id="amount" name="amount" placeholder="Amount" required>
            </div>
            <button type="submit">Submit</button>
          </form>
          `);
        break;
      case 'POST':
        if (req.url !== '/add-expense') {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('Not Found');

          return;
        }

        req.on('data', (chunk) => {
          chunks.push(chunk);
        });

        req.on('end', async () => {
          const body = Buffer.concat(chunks).toString();
          let obj;

          try {
            if (contentType?.includes(JSON_TYPE)) {
              obj = JSON.parse(body);
            } else {
              const params = new URLSearchParams(body);

              obj = Object.fromEntries(params);
            }
          } catch (error) {
            res.writeHead(400, { 'Content-Type': 'text/plain' });
            res.end('Bad Request');

            return;
          }

          if (!obj?.date || !obj?.title || !obj?.amount) {
            res.writeHead(400, { 'Content-Type': 'text/plain' });
            res.end('Bad Request');

            return;
          }

          const final = JSON.stringify(obj, null, '  ');

          try {
            await fs.mkdir(DB_PATH, { recursive: true });
            await fs.writeFile(EXPENSE_PATH, final);
          } catch (error) {
            res.writeHead(500, { 'Content-Type': 'text/plain' });
            res.end('Internal Server Error');

            return;
          }

          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
          });

          res.end(`<html><pre>${final}</pre></html>`);
        });

        break;
      default:
        res.writeHead(405, {
          'Content-Type': 'text/plain',
          Allow: 'GET, POST',
        });
        res.end('Method Not Allowed');
    }
  });

  return server;
}

module.exports = {
  createServer,
};
