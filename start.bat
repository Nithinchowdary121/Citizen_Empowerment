@echo off
start cmd /k "cd frontend && npm start"
cd server && node index.js