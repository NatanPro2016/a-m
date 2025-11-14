from zk import ZK
import mysql.connector.pooling
import time
from datetime import datetime
import traceback

# ===========================
# DATABASE CONFIG
# ===========================
DB_CONFIG = {
    "host": "localhost",
    "user": "root",
    "password": "",
    "database": "hr_db"
}

db_pool = mysql.connector.pooling.MySQLConnectionPool(
    pool_name="zk_pool",
    pool_size=5,
    **DB_CONFIG
)

# ===========================
# SAVE ATTENDANCE (BATCH)
# ===========================
def save_attendance_batch(logs, machine_id):
    if not logs:
        return
    try:
        conn = db_pool.get_connection()
        cursor = conn.cursor()
        values = [(int(log.user_id), log.timestamp, machine_id) for log in logs]
        cursor.executemany("""
            INSERT IGNORE INTO attendance (employee_id, date_time, machine_id)
            VALUES (%s, %s, %s)
        """, values)
        conn.commit()
        print(f"💾 Saved {cursor.rowcount} new logs for machine {machine_id}")
    except Exception as e:
        print("❌ Insert error:", e)
        traceback.print_exc()
    finally:
        try:
            cursor.close()
            conn.close()
        except:
            pass

# ===========================
# UPDATE LAST SYNC
# ===========================
def update_last_sync(machine_id, timestamp):
    try:
        conn = db_pool.get_connection()
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE machines SET last_sync = %s, current_status = 1 WHERE id = %s",
            (timestamp, machine_id)
        )
        conn.commit()
    except Exception as e:
        print(f"❌ Update last_sync error: {e}")
        traceback.print_exc()
    finally:
        try:
            cursor.close()
            conn.close()
        except:
            pass

# ===========================
# UPDATE CURRENT STATUS ONLY
# ===========================
def update_current_status(machine_id, status):
    try:
        conn = db_pool.get_connection()
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE machines SET current_status = %s WHERE id = %s",
            (status, machine_id)
        )
        conn.commit()
        print(f"⚠ Machine {machine_id} set to {'online' if status else 'offline'}")
    except Exception as e:
        print(f"❌ Update current_status error: {e}")
        traceback.print_exc()
    finally:
        try:
            cursor.close()
            conn.close()
        except:
            pass

# ===========================
# LOAD ACTIVE MACHINES
# ===========================
def load_machines():
    try:
        conn = db_pool.get_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM machines WHERE status = 1")
        machines = cursor.fetchall()
        return machines
    except Exception as e:
        print(f"❌ Load machines error: {e}")
        traceback.print_exc()
        return []
    finally:
        try:
            cursor.close()
            conn.close()
        except:
            pass

# ===========================
# SYNC SINGLE MACHINE
# ===========================
def sync_machine(machine):
    try:
        ip = machine["ip"]
        machine_id = machine["id"]
        last_sync = machine.get("last_sync")
        print(f"\n🔌 Connecting to {ip} (Device #{machine_id}) ...")
        zk = ZK(ip, port=4370, timeout=10)
        try:
            conn = zk.connect()
            print(f"✅ Connected → {ip}")
            try:
                logs = conn.get_attendance()
            except Exception as e:
                logs = []
                print(f"⚠ Failed to get logs: {e}")
            if logs:
                new_logs = [log for log in logs if last_sync is None or log.timestamp > last_sync]
                print(f"🆕 {len(new_logs)} new logs found")
                save_attendance_batch(new_logs, machine_id)
                if new_logs:
                    newest_time = max(log.timestamp for log in new_logs)
                    update_last_sync(machine_id, newest_time)
                else:
                    update_current_status(machine_id, 1)
            else:
                print("📭 No logs found")
                update_current_status(machine_id, 1)
        except Exception as e:
            print(f"❌ Cannot connect to {ip}: {e}")
            update_current_status(machine_id, 0)
        finally:
            try:
                conn.disconnect()
                print(f"🔌 Disconnected: {ip}")
            except:
                pass
    except Exception as e:
        print(f"⚠ Unexpected error in sync_machine: {e}")
        traceback.print_exc()

# ===========================
# MAIN LOOP
# ===========================
print("📡 ZKTeco Attendance Sync Started...\n")

while True:
    try:
        machines = load_machines()
        if not machines:
            print("⚠ No active machines found in database")
        for machine in machines:
            sync_machine(machine)
    except Exception as e:
        print(f"⚠ Unexpected error in main loop: {e}")
        traceback.print_exc()
    finally:
        print("\n⏳ Waiting 5 seconds before next sync...\n")
        time.sleep(5)
