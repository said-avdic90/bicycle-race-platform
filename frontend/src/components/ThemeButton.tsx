import { chooseTheme, useTheme } from "../theme";
import { Icon } from "./Icon";

export function ThemeButton() {
  const other = useTheme() === "dark" ? "light" : "dark";
  const label = `Use the ${other} theme`;

  return (
    <button
      type="button"
      className="menu-item max-sm:px-2"
      aria-label={label}
      title={label}
      onClick={() => chooseTheme(other)}
    >
      <Icon name={other === "dark" ? "moon" : "sun"} />
    </button>
  );
}
