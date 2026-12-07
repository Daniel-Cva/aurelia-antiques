import { mount } from "svelte";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource/lora/latin-500.css";
import "./style.css";
import App from "./App.svelte";
mount(App, { target: document.getElementById("app") });
