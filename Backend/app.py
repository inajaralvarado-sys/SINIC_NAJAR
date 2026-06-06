from flask import Flask, jsonify, request
from flask_cors import CORS
from db import query

app = Flask(__name__)
CORS(app)

# --- Listar tablas disponibles ---
@app.route("/api/tables", methods=["GET"])
def get_tables():
    rows = query("""
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
        ORDER BY table_name
    """)
    return jsonify([r["table_name"] for r in rows])

# --- Consultar una tabla ---
@app.route("/api/table/<nombre>", methods=["GET"])
def get_table_data(nombre):
    # Sanitizamos el nombre para evitar SQL injection
    tablas = query("""
        SELECT table_name FROM information_schema.tables
        WHERE table_schema = 'public'
    """)
    nombres_validos = [t["table_name"] for t in tablas]
    if nombre not in nombres_validos:
        return jsonify({"error": "Tabla no encontrada"}), 404

    page = int(request.args.get("page", 1))
    limit = int(request.args.get("limit", 50))
    offset = (page - 1) * limit

    rows = query(f'SELECT * FROM "{nombre}" LIMIT %s OFFSET %s', (limit, offset))
    count = query(f'SELECT COUNT(*) as total FROM "{nombre}"')
    return jsonify({
        "data": rows,
        "total": count[0]["total"],
        "page": page,
        "limit": limit
    })

# --- Ejecutar SQL personalizado ---
@app.route("/api/query", methods=["POST"])
def run_query():
    body = request.get_json()
    sql = body.get("sql", "").strip()
    if not sql:
        return jsonify({"error": "SQL vacío"}), 400
    try:
        result = query(sql)
        return jsonify({"result": result})
    except Exception as e:
        return jsonify({"error": str(e)}), 400

if __name__ == "__main__":
    app.run(debug=True, port=5000)