import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      letterSpacing: {
        "wide-ui": "0.14em"
      }
    }
  },
  plugins: []
};

export default config;
