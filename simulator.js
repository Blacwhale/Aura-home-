import mqtt from 'mqtt';

const BROKER_URL = 'mqtt://broker.emqx.io:1883';
const SENSOR_TOPIC_PREFIX = 'aura/sensors/';

console.log("=========================================");
console.log("   AURA IoT HARDWARE SIMULATOR STARTING  ");
console.log("=========================================");

try {
  const client = mqtt.connect(BROKER_URL);

  client.on('connect', () => {
      console.log("[✔] Connected to EMQX Public Broker at", BROKER_URL);
      console.log("[✔] Commencing background telemetry broadcast...");
      console.log("-----------------------------------------");
      
      // Simulate physical window being opened after 10 seconds
      setTimeout(() => {
          const windowPayload = {
              id: 'window-1',
              name: 'Living Room Window',
              value: true,
              type: 'contact',
              unit: '',
              lastUpdated: new Date().toISOString()
          };
          client.publish(`${SENSOR_TOPIC_PREFIX}window-1`, JSON.stringify(windowPayload));
          console.log(`[📡] TRIGGER: Window Opened! (Check the React Dashboard for AC shutoff)`);
          
          // reset window to Closed after 8 
          setTimeout(() => {
              const windowClosedPayload = { ...windowPayload, value: false, lastUpdated: new Date().toISOString() };
              client.publish(`${SENSOR_TOPIC_PREFIX}window-1`, JSON.stringify(windowClosedPayload));
              console.log(`[📡] TRIGGER: Window Closed! (You can now turn on the AC)`);
          }, 8000);
      }, 10000);

      // Simulate Temperature fluctuations every 15 seconds
      setInterval(() => {
          const tempPayload = {
              id: 'temp-1',
              name: 'Living Room Temp',
              value: parseFloat((Math.random() * 5 + 18).toFixed(1)), // Between 18C and 23C
              type: 'temperature',
              unit: '°C',
              lastUpdated: new Date().toISOString()
          };
          client.publish(`${SENSOR_TOPIC_PREFIX}temp-1`, JSON.stringify(tempPayload));
          console.log(`[📡] Published simulated Temperature: ${tempPayload.value}°C`);
      }, 15000);

      // Simulate motion every 30 seconds
      setInterval(() => {
          const motionPayload = {
              id: 'motion-1',
              name: 'Living Room Motion',
              value: true,
              type: 'motion',
              unit: '',
              lastUpdated: new Date().toISOString()
          };
          client.publish(`${SENSOR_TOPIC_PREFIX}motion-1`, JSON.stringify(motionPayload));
          console.log(`[📡] Published simulated Motion: True (Occupancy Detected)`);
          
          // reset motion after 5 secs
          setTimeout(() => {
              const motionOffPayload = { ...motionPayload, value: false, lastUpdated: new Date().toISOString() };
              client.publish(`${SENSOR_TOPIC_PREFIX}motion-1`, JSON.stringify(motionOffPayload));
              console.log(`[📡] Published simulated Motion: False`);
          }, 5000);
      }, 30000);
      // Simulate Humidity every 20 seconds
      setInterval(() => {
          const humidityPayload = {
              id: 'humidity-1',
              name: 'Living Room Humidity',
              value: parseFloat((Math.random() * 20 + 40).toFixed(1)), // Between 40% and 60%
              type: 'humidity',
              unit: '%',
              lastUpdated: new Date().toISOString()
          };
          client.publish(`${SENSOR_TOPIC_PREFIX}humidity-1`, JSON.stringify(humidityPayload));
          console.log(`[📡] Published simulated Humidity: ${humidityPayload.value}%`);
      }, 20000);

      // Simulate Light level every 25 seconds
      setInterval(() => {
          const lightPayload = {
              id: 'light-1',
              name: 'Living Room Light',
              value: Math.floor(Math.random() * 500 + 300), // Between 300 and 800 lux
              type: 'light',
              unit: 'lux',
              lastUpdated: new Date().toISOString()
          };
          client.publish(`${SENSOR_TOPIC_PREFIX}light-1`, JSON.stringify(lightPayload));
          console.log(`[📡] Published simulated Light: ${lightPayload.value} lux`);
      }, 25000);
  });

  client.on('error', (err) => {
      console.error(`[X] MQTT Connection Error:`, err.message);
  });
} catch (e) {
  console.error("Failed to start simulator. Ensure 'mqtt' is installed.");
}
