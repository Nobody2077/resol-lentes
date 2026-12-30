@echo off
cd /d "%~dp0sitio"
start "" msedge http://127.0.0.1:8753
py -m http.server 8753 --bind 127.0.0.1
