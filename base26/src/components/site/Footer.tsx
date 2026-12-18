import { Link } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { InstagramIcon, TikTokIcon } from "@/components/icons/SocialIcons";
import bamaroufStudioLogoFull from "@/assets/bamarouf-studio-logo-full.png";
import signature from "@/assets/signature.webp";
import {
  getWhatsappHref,
  emailHref,
  CONTACT_EMAIL,
  WHATSAPP_DISPLAY,
  INSTAGRAM_URL,
  TIKTOK_URL,
} from "@/lib/contact";
import { BidiText, siteCopy, useLanguage } from "@/lib/language";

const BAMAROUF_STUDIO_URL = "https://bamaroufstudio.com";

export function Footer() {
  const { language } = useLanguage();
  const t = siteCopy[language];
  const whatsappUrl = getWhatsappHref(language);

  return (
    <footer className="site-footer relative border-t border-bronze/10 bg-ink">
      <div className="site-footer__inner w-full px-6 py-16 md:px-10 md:py-20 lg:px-14">
        <div className="site-footer__grid grid grid-cols-1 gap-12 md:grid-cols-12 md:gap-16">
          <div className="site-footer__brand md:col-span-5">
            <Link
              to="/"
              className="site-footer__brand-logo inline-flex"
              aria-label={`Tarik Bamarouf ${t.nav.home}`}
            >
              <img
                src={signature}
                alt="Tarik Bamarouf"
                loading="lazy"
                decoding="async"
                className="h-auto w-[250px] drop-shadow-[0_14px_38px_oklch(0.72_0.09_70/.16)] md:w-[330px]"
              />
            </Link>
            <p className="site-footer__headline mt-8 max-w-md font-serif text-2xl font-light leading-snug text-foreground/90 md:text-3xl">
              <BidiText>{t.footer.headline}</BidiText>
            </p>

            <div className="site-footer__actions mt-9 flex flex-wrap gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${t.footer.whatsapp}: ${WHATSAPP_DISPLAY}`}
                className="site-footer__action inline-flex items-center gap-3 bg-bronze px-6 py-3 text-[10px] uppercase tracking-editorial text-ink transition-colors duration-500 hover:bg-bronze-soft"
              >
                {t.footer.whatsapp}
              </a>
              <a
                href={emailHref}
                aria-label={`${t.footer.email}: ${CONTACT_EMAIL}`}
                className="site-footer__action inline-flex items-center gap-3 border border-bronze/20 px-6 py-3 text-[10px] uppercase tracking-editorial text-foreground/90 transition-colors duration-500 hover:border-bronze/60 hover:text-bronze"
              >
                {t.footer.email}
              </a>
            </div>
          </div>

          <div className="site-footer__left-group">
            <div className="site-footer__nav md:col-span-3">
              <p className="site-footer__label mb-6 text-[10px] uppercase tracking-luxury text-bronze">
                {t.footer.navigate}
              </p>
              <ul className="site-footer__nav-list space-y-3 font-serif text-xl font-light">
                <li>
                  <Link to="/" className="link-underline">
                    {t.nav.home}
                  </Link>
                </li>
                <li>
                  <Link to="/work" className="link-underline">
                    {t.nav.work}
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="link-underline">
                    {t.nav.about}
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="link-underline">
                    {t.nav.contact}
                  </Link>
                </li>
                <li>
                  <a
                    href="/"
                    target="_top"
                    data-experience-gateway=""
                    className="site-footer__experience"
                    dir={language === "ar" ? "rtl" : "ltr"}
                  >
                    {language === "ar" ? "اختيار التجربة" : "Choose experience"}
                    <bdi dir="ltr">2026 / 2027</bdi>
                  </a>
                </li>
              </ul>
            </div>

            <div className="site-footer__direct md:col-span-4">
              <div className="site-footer__direct-content">
                <p className="site-footer__label mb-6 text-[10px] uppercase tracking-luxury text-bronze">
                  {t.footer.direct}
                </p>
                <ul className="site-footer__contact-list space-y-3 font-serif text-xl font-light">
                  <li>
                    <a
                      href={emailHref}
                      aria-label={`${t.footer.email}: ${CONTACT_EMAIL}`}
                      className="footer-contact-row link-underline"
                    >
                      {CONTACT_EMAIL}
                    </a>
                  </li>
                  <li>
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${t.footer.whatsapp}: ${WHATSAPP_DISPLAY}`}
                      className="footer-contact-row footer-contact-row--whatsapp link-underline"
                    >
                      <MessageCircle className="footer-contact-row__icon" aria-hidden="true" />
                      {WHATSAPP_DISPLAY}
                    </a>
                  </li>
                </ul>
              </div>
              <nav className="footer-social" aria-label={t.footer.socialLabel}>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t.footer.instagramLabel}
                  className="footer-social__link"
                >
                  <InstagramIcon className="footer-social__icon" />
                </a>
                <a
                  href={TIKTOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t.footer.tiktokLabel}
                  className="footer-social__link"
                >
                  <TikTokIcon className="footer-social__icon" />
                </a>
              </nav>
            </div>
          </div>
        </div>

        <div className="site-footer__secondary-row" aria-label={t.footer.socialLabel}>
          <nav className="footer-social footer-social--secondary" aria-label={t.footer.socialLabel}>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.footer.instagramLabel}
              className="footer-social__link"
            >
              <InstagramIcon className="footer-social__icon" />
            </a>
            <a
              href={TIKTOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.footer.tiktokLabel}
              className="footer-social__link"
            >
              <TikTokIcon className="footer-social__icon" />
            </a>
          </nav>
          <div className="site-footer__actions site-footer__actions--secondary">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t.footer.whatsapp}: ${WHATSAPP_DISPLAY}`}
              className="site-footer__action inline-flex items-center gap-3 bg-bronze px-6 py-3 text-[10px] uppercase tracking-editorial text-ink transition-colors duration-500 hover:bg-bronze-soft"
            >
              {t.footer.whatsapp}
            </a>
            <a
              href={emailHref}
              aria-label={`${t.footer.email}: ${CONTACT_EMAIL}`}
              className="site-footer__action inline-flex items-center gap-3 border border-bronze/20 px-6 py-3 text-[10px] uppercase tracking-editorial text-foreground/90 transition-colors duration-500 hover:border-bronze/60 hover:text-bronze"
            >
              {t.footer.email}
            </a>
          </div>
        </div>

        <div className="my-10 mt-16 h-px bg-bronze/20 md:mt-20" />

        <div className="flex flex-col items-start justify-between gap-4 text-[10px] uppercase tracking-editorial text-muted-foreground md:flex-row md:items-center">
          <span>
            <BidiText>{t.footer.rights}</BidiText>
          </span>
          <a
            href={BAMAROUF_STUDIO_URL}
            aria-label={t.nav.studioLabel}
            className="footer-studio-signature"
            dir={language === "ar" ? "rtl" : "ltr"}
          >
            <img
              src={bamaroufStudioLogoFull}
              alt=""
              loading="lazy"
              decoding="async"
              className="footer-studio-signature__mark"
            />
            <span className="footer-studio-signature__text">
              <BidiText>{t.footer.studioSignature}</BidiText>
            </span>
          </a>
          <span>
            <BidiText>{t.footer.location}</BidiText>
          </span>
        </div>
      </div>
    </footer>
  );
}
