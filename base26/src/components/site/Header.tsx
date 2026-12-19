import {CopyMenu} from "../CopyMenu";
import signature from "@/assets/signature.webp";
import { CornerDownLeft } from "lucide-react";
import { useLanguage } from "@/lib/language";

export function Header() {
  const { language, toggleLanguage } = useLanguage();
  const ar=language==="ar";
  return <header className="site-header unified-classic-header fixed left-0 right-0 top-0 z-50 border-b border-bronze/10 bg-background/76 backdrop-blur-md py-3">
    <a href="/?tb-intro=played" aria-label={ar?"العودة للساحة":"Return to plaza"}><img src={signature} alt="Tarik Bamarouf" className="w-[142px] md:w-[178px] h-auto"/></a>
    <div><CopyMenu ar={ar}/><a href="/?tb-intro=played" className="classic-plaza"><CornerDownLeft size={17}/><span>{ar?"الساحة":"Arrival plaza"}</span></a><button type="button" aria-label={ar?"English":"العربية"} onClick={toggleLanguage}>{ar?"EN":"عربي"}</button></div>
  </header>;
}
