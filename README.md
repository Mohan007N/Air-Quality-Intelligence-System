# ECO IITH — Air Quality Dashboard

Lightweight Flask + SocketIO dashboard for simulated air-quality sensors.

## Contents
- `app.py` — Flask application and SocketIO server
- `data_simulator.py` — simple simulator providing `simulator` and `start_simulation_loop`
- `config.py` — application configuration
- `requirements.txt` — Python dependencies
- `templates/`, `static/` — frontend HTML/CSS/JS
- `utils/` — helper modules (`data_processor.py`, `alert_system.py`)

## Prerequisites
- Windows with Python 3.11+ (project uses a virtual environment at `.venv` in this workspace)

## Setup (PowerShell)
```powershell
# create venv (if not present)
python -m venv .venv

# activate venv in PowerShell
.\.venv\Scripts\Activate.ps1

# install dependencies
pip install -r requirements.txt
```

## Running the app
From the activated virtualenv (PowerShell):

```powershell
# run the Flask/SocketIO server
python app.py
```

Or run directly with the venv Python executable:

```powershell
& ".\ .venv\Scripts\python.exe" app.py
```

The server listens on `http://localhost:5000` by default. The `data_simulator` loop is started automatically when running `app.py`.

## Notes
- `requirements.txt` includes `eventlet` and `Flask-SocketIO`; these are required for WebSocket support.
- Edit configuration values in `config.py`.
- The simulator implementation is intentionally minimal for demo use; extend `data_simulator.py` to integrate real sensors or persist data.

## Next steps
- Run `app.py` and open `http://localhost:5000` to view the dashboard.
- If you want, I can start the app for you, or add a small CONTRIBUTING or Dockerfile next.
