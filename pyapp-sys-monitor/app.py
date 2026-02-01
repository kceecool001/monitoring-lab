from flask import Flask, render_template, jsonify
import psutil

app = Flask(__name__)

def get_stats():
    cpu = psutil.cpu_percent()
    ram = psutil.virtual_memory()
    disk = psutil.disk_usage('/')
    net = psutil.net_io_counters()

    return {
        "cpu": cpu,
        "ram_percent": ram.percent,
        "ram_used": ram.used // (1024**2),
        "ram_total": ram.total // (1024**2),
        "disk_percent": disk.percent,
        "disk_used": disk.used // (1024**3),
        "disk_total": disk.total // (1024**3),
        "net_sent": net.bytes_sent // 1024,
        "net_recv": net.bytes_recv // 1024
    }

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/processes")
def processes():
    procs = sorted(psutil.process_iter(['pid', 'name', 'cpu_percent', 'memory_percent']),
                   key=lambda p: p.info['cpu_percent'], reverse=True)[:5]
    return jsonify([p.info for p in procs])

@app.route("/stats")
def stats():
    return jsonify(get_stats())

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)


