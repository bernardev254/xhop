import preset from "@xhop/config/tailwind-preset";

/** @type {import('tailwindcss').Config} */
const config = {
  presets: [preset],
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
    "./lib/**/*.{js,jsx}",
    "../../packages/ui/src/**/*.{js,jsx}",
  ],
};

export default config;
