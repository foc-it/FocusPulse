# Third-Party Notices & Open-Source Attributions

FocusPulse incorporates open-source libraries, icon sets, runtime toolkits, and web technologies under their respective licenses. Copyright and licensing for FocusPulse itself are governed by [LICENSE](LICENSE).

---

## Core Application Runtime & Build Tooling

| Package / Dependency | Version / Ecosystem | Purpose in FocusPulse | License |
|---|---|---|---|
| **Tauri** (`@tauri-apps/api`, `@tauri-apps/cli`, `tauri`) | `2.x` (JS + Rust) | Native Windows desktop shell, tray integration, system audio playback, OAuth loopback server, and Android native container | Apache-2.0 / MIT |
| **tauri-plugin-opener** & **tauri-plugin-single-instance** | `2.x` | Native OS URL launching and single-instance desktop focus lock | Apache-2.0 / MIT |
| **Capacitor** (`@capacitor/core`, `@capacitor/android`, `@capacitor/cli`) | `^6.1.2` | Android webview bridge and mobile packaging support | MIT |
| **Vite** | `^5.4.10` (App) / `^6.2.0` (Showcase) | Frontend module bundling and static build output | MIT |
| **Tailwind CSS** | `^3.4.19` (App) / `^4.0.9` (Showcase) | Utility-first styling system and responsive layout primitives | MIT |
| **Font Awesome Free** (`@fortawesome/fontawesome-free`) | `^7.3.1` | Vector iconography across core dashboard views | CC BY 4.0 / SIL OFL 1.1 / MIT |
| **serde** & **serde_json** | `1.x` (Rust) | Structured serialization across Tauri IPC commands | Apache-2.0 / MIT |

## Official Showcase & Documentation Site (`site/`)

| Package / Dependency | Version | Purpose | License |
|---|---|---|---|
| **React** & **React DOM** | `^19.0.0` | Component rendering for the showcase, project directory, and downloads pages | MIT |
| **React Router DOM** | `^7.2.0` | Client-side HashRouter routing (`#/`, `#/projects`, `#/downloads`) | MIT |
| **Motion** (`motion/react`) | `^12.4.7` | Spring-based transitions, reveal motion, and scroll/hover animations | MIT |
| **GSAP** | `^3.12.7` | Precision timeline choreography | Standard GSAP License |
| **Lucide React** | `^0.475.0` | Crisp UI icons across the Showcase landing & release pages | ISC |
| **clsx** & **tailwind-merge** | `^2.1.1` / `^3.0.2` | Conditional class merging utilities | MIT |

## Cloud & Platform Services

- **Firebase SDK** (Authentication & Cloud Firestore): Real-time user authentication and offline-first multi-device cloud synchronization (`firestore.rules`).
- **Google Fonts / Typography & WebGL Shaders**: Custom typography tokens and interactive canvas/WebGL visual effects (`js/dotgrid.js`, `site/src/components/animations/`).

---

All third-party trademarks, logos, and copyrights remain the property of their respective owners.
