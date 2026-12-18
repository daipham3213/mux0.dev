import { Crt } from "../components/crt.tsx";
import { mount } from "../components/layout.tsx";
import { Terminal } from "../features/shell/terminal.tsx";

mount(
  <Crt>
    <Terminal />
  </Crt>,
  { bleed: true },
);
