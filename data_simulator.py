import random
import threading
import time
from dataclasses import dataclass
from datetime import datetime, timedelta
from enum import Enum
from typing import List, Any


class SensorStatus(Enum):
	ONLINE = "ONLINE"
	OFFLINE = "OFFLINE"


class SensorType(str):
	pass


@dataclass
class Sensor:
	id: str
	name: str
	type: Any
	latitude: float
	longitude: float
	status: SensorStatus
	zone: str = "residential"
	manufacturer: str = ""
	installed_date: str = ""
	last_calibration: str = ""
	next_calibration: str = ""
	parameters: List[str] = None


class Simulator:
	def __init__(self):
		self.sensors: List[Sensor] = []
		# seed with a few default sensors
		for i in range(1, 6):
			s = Sensor(
				id=f"SEN{i:03}",
				name=f"Sensor {i}",
				type=SensorType("pm"),
				latitude=17.44 + i * 0.01,
				longitude=78.38 + i * 0.01,
				status=SensorStatus.ONLINE,
				parameters=["pm25", "pm10", "temperature", "humidity"],
			)
			self.sensors.append(s)

	def _sensor_output(self, s: Sensor):
		return {
			'id': s.id,
			'name': s.name,
			'lat': s.latitude,
			'lng': s.longitude,
			'status': s.status.name,
			'parameters': s.parameters or [],
			'aqi': random.randint(25, 150),
			'last_updated': datetime.now().strftime('%H:%M:%S')
		}

	def get_all_sensor_data(self):
		return [self._sensor_output(s) for s in self.sensors]

	def get_historical_data(self, sensor_id: str, days: int = 7):
		points = []
		total_hours = max(1, days * 24)
		for h in range(total_hours):
			ts = datetime.now() - timedelta(hours=h)
			points.append({
				'time': ts.isoformat(),
				'aqi': random.randint(20, 160),
				'pm25': random.uniform(5, 80),
				'pm10': random.uniform(10, 120)
			})
		return list(reversed(points))

	def update_loop(self, interval: int = 5):
		while True:
			time.sleep(interval)
			# simple periodic update (no persistent state change required for demo)
			for s in self.sensors:
				# could update attributes if needed
				pass


simulator = Simulator()


def start_simulation_loop(interval: int = 5):
	t = threading.Thread(target=simulator.update_loop, args=(interval,), daemon=True)
	t.start()
	return t


# Export symbols expected by app.py
Sensor = Sensor
SensorType = SensorType
SensorStatus = SensorStatus
