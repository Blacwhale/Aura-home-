# Aura Intelligence — Context-Aware Smart Home Dashboard

## Executive Summary
Aura is an advanced, algorithmically driven IoT dashboard designed to move beyond manual "smart home" switches. Instead of relying purely on user input, the system autonomously predicts and determines the optimal state of connected appliances based on localized environmental context (Time, Occupancy, Weather, Temperature, Mood). 

The platform operates entirely locally using heuristic modeling and a K-Nearest Neighbors (KNN) algorithm, completely bypassing cloud ML APIs. It features robust MQTT integration to communicate with physical IoT hardware (e.g., ESP32 edge devices).

---

## 🏫 Academic & Architectural Justifications (Professor's Guide)

Aura was designed to satisfy rigorous academic standards for distributed systems and IoT architecture:

1. **Hardware-Software Decoupling (The Role of Simulators):** 
   By utilizing **Wokwi** (MicroPython hardware emulation) and **MQTTX** (WebSocket/Cloud interfacing), the architecture proves that the React backend is completely decoupled from the physical sensor layer. It relies entirely on standardized MQTT pub/sub contracts. This demonstrates that the system can scale to hundreds of real-world ESP32 microcontrollers without altering a single line of React code.
2. **Fault Tolerance & Dead-Peer Detection (DPD):**
   A critical vulnerability in IoT is node failure (e.g., dead batteries, network drops). Aura implements real-time **Dead-Peer Detection**. If a sensor node fails to broadcast telemetry within a 15-second heartbeat window, the engine automatically isolates the node, flags it as `OFFLINE`, and prevents stale data from corrupting the ML logic engine.
3. **Temporal Scheduling (Real-Time Clock Engine):**
   Unlike basic "smart switches" that require manual toggling, Aura features an integrated **Real-Time Clock (RTC) Sync Engine**. When activated, the system binds to the local system clock, automatically transitioning the house through operational states (Morning, Afternoon, Evening, Night) and autonomously engaging security protocols (e.g., the Smart Lock) based on the absolute passage of time.

---

## 🏗️ System Architecture & Data Flow

```mermaid
flowchart LR
    subgraph Frontend [React Application Layer]
        Dashboard[Dashboard UI]
        Engine{KNN Context Engine}
        MQTTClient[MQTT WSS Client]
    end

    subgraph StateManagement [Persistence]
        LocalDB[(State Memory)]
        Firebase[(Cloud Sync - Optional)]
    end

    subgraph HardwareLayer [IoT Hardware]
        EMQX[EMQX Public Broker]
        ESP32[ESP32 / Simulators]
        Sensors[(Temp/Motion/Window)]
        Relays[High-Voltage Relays]
    end

    %% Flow
    Dashboard <--> Engine
    Engine <-->|Read/Write History| LocalDB
    Engine -.->|Sync Metadata| Firebase
    MQTTClient <-->|Pub/Sub QoS 1| EMQX
    Dashboard <--> MQTTClient
    EMQX <-->|Telemetry & Control| ESP32
    ESP32 --> Sensors
    ESP32 --> Relays
```

---

## ⚙️ Core Components Explained

### 1. The React Frontend (`App.tsx` & Components)
The UI acts as the central command hub. It tracks the global state of all appliances and listens for context changes. It incorporates safety mechanisms (like React Strict Mode side-effect protection) to ensure that concurrent MQTT broadcasts and internal React state updaters do not conflict, preventing infinite feedback loops.

### 2. The Decision Engine (`src/lib/engine.ts`)
This is the "Brain" of the operation. It evaluates every appliance using two distinct mathematical operations:
1. **Heuristic Matrix:** Hardcoded rules representing "common sense." (E.g., if the user is *Working*, watching TV is penalized heavily with a `-5` score).
2. **KNN (K-Nearest Neighbors) Learner:** A client-side machine learning algorithm that scans previous sessions stored in memory. It compares the current spatial/temporal context against past data. If it detects a strong pattern (the user manually turned on the TV while working 3 times), it generates a `+10` dimensional similarity boost. This "Strong Learner" forces the AI to adapt to the user's habits, actively overriding the foundational heuristic boundaries.

### 3. Safety & Fallback Automation (`src/lib/automation.ts`)
Handles baseline conditional formatting and emergency hardware overrides. For example, if the core backend detects that an HVAC system (AC or Heater) is consuming power while a window is physically open, it automatically triggers an emergency shut-off independently of the AI engine.

### 4. The MQTT Communication Bridge (`src/lib/mqtt.ts`)
IoT hardware primarily runs on limited resources, making HTTP overhead too heavy. Aura solves this by implementing **MQTT (Message Queuing Telemetry Transport)** over WebSockets. 
- It uses a central `broker.emqx.io` server.
- Devices `publish` telemetry, and the React app `subscribes` to them.
- It operates on **QoS 1 (At Least Once)** delivery, meaning the broker guarantees that control signals sent to hardware (like turning on a light bulb) are acknowledged and not lost during network drops.

### 5. Hardware Simulator (`simulator.js`)
Because demonstrating physical hardware (breadboards, wires, 220V relays) in a presentation environment is difficult, this Node.js script acts as a "Virtual Microcontroller."
- It connects to the exact same MQTT topics as the frontend.
- It sequentially publishes simulated sensor telemetry:
  - **Window Safety Trigger:** Opens the window on an interval, allowing the presenter to demonstrate the React dashboard's emergency AC shut-off capabilities dynamically.
  - **Auto-Close Reset:** The simulator automatically closes the window 8 seconds later to prevent system lockups.
  - **Environmental Polling:** Publishes shifting temperature data (`18°C` to `23°C`) and motion detection events.

### 6. Live Online Simulators
To easily demonstrate live IoT network flows without physical hardware or a local Node runtime, Aura integrates direct links to two robust online simulators within the `MQTT Sensors` panel of the dashboard:
- **Wokwi Simulator:** A web-based ESP32 simulator. You can write mock hardware C++ code that connects to the EMQX broker over WiFi and broadcasts telemetry (like `aura/sensors/temp-living-room`) directly to your Aura React app.
- **HiveMQ WebSocket Client:** A user-friendly graphical UI to quickly publish JSON payloads to Aura's subscribed topics. Ideal for rapidly testing different edge cases (like extreme temperature spikes or rapid motion detection) without writing code.

---

## 📍 Sensor Location Architecture

Aura dynamically parses location data from the MQTT telemetry streams. Rather than hardcoding sensor IDs to UI elements, the system reads the `name` attribute in the JSON payload (e.g., `{"name": "Living Room Temp", "value": 24.5}`). 

This allows Aura to dynamically map where sensors are physically located. In the Local Simulator (`npm run simulator`), sensors are explicitly prefixed with their room locations (e.g., `Living Room Window`, `Living Room Motion`, `Living Room Light`). As soon as the React frontend connects to the MQTT broker and receives these messages, it automatically groups and displays these explicit locational names in the Sensor Panel, giving users a clear topological overview of their smart home.

---

## 🎓 Presentation Guide (Live Demos to Show)

If asked to demonstrate the system's technical depth, use these two specific examples:

### Demo 1: Real-Time Hardware Overrides
1. Turn on the **Air Conditioning** manually.
2. In the terminal, start the simulator (`npm run simulator`).
3. **What happens:** 10 seconds later, the simulator broadcasts `{"value": true}` to the `aura/sensors/window-1` MQTT topic. 
4. **Explanation:** The React dashboard reads this hardware interrupt. It evaluates the boolean state, cross-references it with the AC's power consumption, and immediately executes a "Safety Override," shutting down the virtual circuit to conserve energy without user intervention.

### Demo 2: The KNN Machine Learning Algorithm
1. Set the dashboard context to **Time: Night** and **Mood: Working**. The heuristics will intentionally turn OFF the TV to promote focus.
2. Manually toggle the **Smart TV** ON.
3. Change the context away (e.g., to Morning/Relaxing), and then switch back to **Night/Working**. The system will turn the TV OFF again.
4. Turn it ON manually again.
5. **What happens:** The next time you switch the context back to Night/Working, the KNN engine takes over.
6. **Explanation:** The engine has detected a local data pattern mathematically similar to a cluster of past actions. Because the KNN weighting (`+10`) is designed to overpower the hardcoded heuristic constraints (`-5`), the AI dynamically abandons its baseline coding and autonomously turns the TV ON, proving true contextual learning behavior.

### Demo 3: Using the MQTTX Live Online Simulator
This is the easiest way to demonstrate live cloud connectivity and location mapping.
1. Click the **MQTTX Web Client** button in the dashboard's MQTT Sensors panel.
2. The browser will open the official EMQX MQTTX App (`https://mqttx.app/web/`).
3. Click the **+ New Connection** button.
4. Set the **Host** to `broker.emqx.io` and the **Port** to `8084` (leave the `wss://` prefix). Click **Connect**.
5. In the bottom right corner, set the **Topic** to: `aura/sensors/temp-kitchen`
6. In the Payload box below it, enter:
   ```json
   {
     "name": "Kitchen Temperature",
     "value": 31.5,
     "unit": "°C"
   }
   ```
   **Alternative Payloads to Try:**
   - **Window Sensor** (Topic: `aura/sensors/window-bedroom`):
     ```json
     { "name": "Bedroom Window", "value": true, "unit": "" }
     ```
   - **Humidity Sensor** (Topic: `aura/sensors/humidity-bathroom`):
     ```json
     { "name": "Bathroom Humidity", "value": 85.0, "unit": "%" }
     ```
7. Click **Publish**. 
8. **What happens:** The Aura dashboard instantly captures this cloud message, dynamically creates new sensor cards based on the names provided, and updates the logic engine context.

### Demo 4: Using the Wokwi Hardware Emulator (Sensors)
This proves the platform works with embedded code on physical IoT microcontrollers.
1. Click the **Wokwi Simulator** button in the dashboard.
2. The browser will open a virtual ESP32 microcontroller environment running **MicroPython** (`main.py`).
3. Delete any default code in `main.py` and paste the following Python script to simulate a Motion Sensor:

```python
import network
import time
from umqtt.simple import MQTTClient

print("Connecting to WiFi...", end="")
wifi = network.WLAN(network.STA_IF)
wifi.active(True)
wifi.connect('Wokwi-GUEST', '')
while not wifi.isconnected():
    print(".", end="")
    time.sleep(0.5)

print("\nConnecting to MQTT broker...")
client = MQTTClient("ESP32_Aura_Motion", "broker.emqx.io")
client.connect()

payload = '{"name": "Front Door Motion", "value": true, "unit": ""}'
client.publish(b"aura/sensors/motion-frontdoor", payload)
print("Motion payload published to Aura Dashboard!")
```

4. Click the green **Play** button to boot the virtual ESP32.
5. **What happens:** The ESP32 connects to the WiFi, connects to the MQTT broker, and publishes the payload. The Aura dashboard reacts in real-time, displaying the event and automatically switching the Home Context presence.

### Demo 5: Two-Way Hardware Control (Live LED Actuation)
This is the ultimate proof of decoupled architecture. You will control a physical/simulated LED from your React Dashboard over the internet.
1. In Wokwi, add an **LED** component to your ESP32.
2. Connect the **bent leg (Anode)** to **D5**, and the **straight leg (Cathode)** to **GND**.
3. Paste this MicroPython code to listen for Dashboard commands:

```python
import network
import time
import json
import ubinascii
import machine
from machine import Pin
from umqtt.simple import MQTTClient

# Setup the LED on Pin 5
led = Pin(5, Pin.OUT)
led.value(0) 

# Create a unique Client ID using MAC Address
CLIENT_ID = b"wokwi-esp32-" + ubinascii.hexlify(machine.unique_id())
TOPIC_SUB = b"aura/appliances/living-room-lights"

def connect_wifi():
    print("Connecting to WiFi...")
    sta_if = network.WLAN(network.STA_IF)
    sta_if.active(True)
    sta_if.connect("Wokwi-GUEST", "")
    while not sta_if.isconnected():
        time.sleep(0.5)

def mqtt_callback(topic, msg):
    try:
        payload = json.loads(msg.decode('utf-8'))
        if "state" in payload:
            if payload["state"] == "ON":
                led.value(1) # Turn LED ON
                print(">>> Action: Physical LED turned ON! 💡")
            elif payload["state"] == "OFF":
                led.value(0) # Turn LED OFF
                print(">>> Action: Physical LED turned OFF! ⬛")
    except Exception as e:
        pass

def connect_mqtt():
    print("Connecting to MQTT broker...")
    client = MQTTClient(CLIENT_ID, "broker.emqx.io", keepalive=60)
    client.set_callback(mqtt_callback)
    client.connect()
    client.subscribe(TOPIC_SUB)
    return client

try:
    connect_wifi()
    client = connect_mqtt()
    print("Simulator running! Waiting for Dashboard commands...")
    while True:
        client.wait_msg() 
except Exception as e:
    print("Error:", e)
```

4. Click **Play** in Wokwi. 
5. Go to your Aura React Dashboard and toggle the power button for the **Living Room Lights**.
6. **What happens:** The React App publishes an MQTT command. The Wokwi ESP32 receives it instantly, and the red LED on the screen physically glows bright red, completing the real-time IoT hardware loop!
