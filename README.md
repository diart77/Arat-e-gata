# Arat e Gata

Football-field booking marketplace for Kosovo. Businesses list their fields; players book a field and can open
their reservation so other players can ask to join.

Group project for **Programimi në Ueb nga Ana e Klientit** (Client-Side Web Programming), FIEK, University of Prishtina.

## Team

| Member | Role | Parts |
|---|---|---|
| Diart Nika | Project lead | Project base, Home, Businesses, React version, PR reviews |
| Gent | Developer | Log in / Sign up, Fields, Reservations |
| Rinor | Developer | Admin layout + Dashboard, Admin My Fields, Profile |
| Jon | Developer | Admin Reservations, Admin Hours & Prices, Admin Business Profile |

## Tech

- **Main site:** HTML5, CSS3, JavaScript (ES6+), jQuery. No backend: data is stored in `localStorage`, seeded from `js/data.js`.
- **React version** (`react-app/`): the Businesses page rebuilt with React + Vite + Material UI.

## Pages

**User side:** Home (`index.html`), Businesses, Fields, Reservations (book a field / join a game), Log in / Sign up, Profile (`pages/`)

**Admin side (business owners):** Dashboard, My Fields, Reservations, Hours & Prices, Business Profile (`admin/`)

## How to run

**Main site:** open the folder in VS Code and start `index.html` with the Live Server extension.
(Opening the file directly works too, but the YouTube hero video needs Live Server and an internet connection.)

**React version:**

```
cd react-app
npm install
npm run dev
```

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Player | player@demo.com | Demo123! |
| Second player (to test joining a game) | player2@demo.com | Demo123! |
| Business (Princi) | business@demo.com | Demo123! |

To reset all data, clear the site's `localStorage` (DevTools → Application → Local Storage → Clear).

## Project management

- Kanban board: https://github.com/users/diart77/projects/1
- Every change was merged into `main` through a pull request reviewed and approved by the project lead.

## Credits

Image sources are listed in [`docs/CREDITS.md`](docs/CREDITS.md).
