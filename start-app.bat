@echo off
title PBVP & Timesheet
echo Starting Unified Server on http://localhost:11567 ...
cd /d %~dp0backend
start "" http://localhost:11567/
.venv\Scripts\python.exe manage.py runserver 127.0.0.1:11567
