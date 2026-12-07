# FERTI-TWIN 3D — Automated Batch-Mixing & Container-Filling Demonstrator

Interactive 3D mechanical and industrial automation model of the **FERTI-TWIN** prototype batch-mixing and container-handling demonstrator. Users can orbit, zoom, switch engineering views, search the Component Directory, inspect individual components with camera focus and highlighting, and simulate the complete physical operating sequence.

## Physical Process Sequence
`Ingredient A Dosing (~1 L Tank A)` → `Ingredient B Dosing (~1 L Tank B)` → `Mixing (24 V DC Geared Motor + PT100 + Upper/Lower EC Probes)` → `Gravity Solenoid Discharge` → `Stationary Isolated Weighing & Filling` → `Servo Positioning & Outfeed Conveyor`

## Technology Stack
- **Frontend Framework**: React 18 (`react`, `react-dom`) + TypeScript (`typescript` 5.6)
- **3D Rendering**: Three.js (`three`), React Three Fiber (`@react-three/fiber`), `@react-three/drei`
- **Styling & Icons**: Tailwind CSS (`tailwindcss`, `postcss`, `autoprefixer`), `lucide-react`
- **Build Tool**: Vite (`vite`, `@vitejs/plugin-react`)

## Setup & Run Commands

### Prerequisites
- Node.js 18+ and npm

### Local Development
```powershell
git clone https://github.com/devHarsha1234/FERTI-TWIN-3D.git
cd FERTI-TWIN-3D
npm install
npm run dev
```

*(If running directly from a local folder such as `H:\FERTI-TWIN\FERTI-TWIN-3D`, skip `git clone` and run `npm install` followed by `npm run dev`.)*

### Production Build & Local Preview
```powershell
npm run build
npm run preview
```

- **Build Command**: `npm run build` (`tsc -b && vite build`)
- **Output Directory**: `dist`

## Interactive Features
- **Clean Assembled View**: Displays the complete industrial machine without permanently visible floating 3D labels.
- **Interactive Component Inspection**: Click any 3D component or select from the right-hand Component Directory / search bar to highlight the part, smoothly focus the camera, and inspect its process role, specifications, quantity, connections, and hardware status.
- **Engineering View Presets**: Assembled Machine, Process Overview, Electrical Panel, Dosing & Mixing, Conveyor & Filling, and X-Ray / Exploded views.
- **Operating Sequence Simulation**: Play/pause step-by-step animation covering Ingredient A dosing, Ingredient B dosing, mixing, gravity solenoid discharge, stationary filling & weighing, and servo-positioned outfeed transport.

## Hardware Baseline Represented
- **Ingredient Storage & Dosing**: Two ~1 L nominal chemical-compatible storage tanks with low-level sensors, Dosing Pump A & Dosing Pump B (24 V DC peristaltic), separate inlet tubing lines with flow-direction arrows.
- **Mixing Vessel & Instrumentation**: 2–3 L gross-capacity cylindrical vessel on vessel weighing assembly, 24 V DC geared mixer motor with PWM speed controller and RPM feedback sensor, vertical shaft, provisional 4-blade impeller, PT100 temperature probe, and Upper & Lower Conductivity (EC) probes.
- **Discharge, Conveyor & Servo Positioning**: Gravity-fed bottom outlet pipe, normally closed 24 V DC solenoid valve, single filling nozzle, Infeed Belt Conveyor, Mitsubishi `HG-KNS-23` servo motor + provisional ball-screw positioning mechanism & physical stopper, mechanically isolated stationary container weighing platform, Outfeed Belt Conveyor + collection staging deck, infeed/filling-station/outfeed container detection sensors, and 6 reusable liquid collection containers.
- **Electrical Control Panel**: Mitsubishi `FX5U-32MT/ES` PLC (main controller), `GS2107-WTBD-N` HMI, `MR-JET-20G` servo amplifier, `MXF100-16-N32` PAC (provisional pending motion architecture confirmation), 24 V DC PWM mixer controller, 24 V DC PSU, separate vessel & container weighing transmitters, RTD & dual-channel EC transmitters, PLC analogue expansion interface, protective devices, and terminal blocks.
