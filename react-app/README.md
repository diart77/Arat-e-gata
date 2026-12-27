# Arat e Gata: Businesses page in React

The Businesses page of the main site, rebuilt with React, Vite and Material UI (MUI).

## Run it

You need [Node.js](https://nodejs.org) (LTS version).

```
cd react-app
npm install
npm run dev
```

Then open the address shown in the terminal (usually http://localhost:5173).

"Book" and the other menu links open the main site. Its address is set in `src/config.js`
(VS Code Live Server: http://127.0.0.1:5500).

## Structure

| File | Purpose |
|---|---|
| `src/App.jsx` | State: search text, filters, sort order, selected business |
| `src/data.js` | Seed data, the same as in the main site |
| `src/helpers.js` | Filtering, sorting and text helpers |
| `src/theme.js` | Colors and fonts for MUI |
| `src/components/` | Navbar, SearchBar, Filters, BusinessGrid, BusinessCard, BusinessDetailsDialog, RatingStars |

Data goes down to the components as props, and changes come back up through functions such as `onChange` and `onSelect`.
