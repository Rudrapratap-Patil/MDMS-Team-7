import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
type ThemeContextValue = { dark:boolean; toggle:()=>void };
const ThemeContext = createContext<ThemeContextValue>({ dark:false, toggle:()=>{} });
export function ThemeProvider({children}:{children:ReactNode}) {
  const [dark,setDark] = useState(localStorage.getItem("mdms-theme") === "dark");
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; localStorage.setItem("mdms-theme", dark ? "dark" : "light"); },[dark]);
  const value = useMemo(() => ({dark,toggle:()=>setDark(v=>!v)}),[dark]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export const useTheme = () => useContext(ThemeContext);
