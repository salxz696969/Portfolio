import { Portfolio } from "@/components/site/Portfolio";
import { PersonJsonLd } from "@/components/site/PersonJsonLd";
import { LocaleProvider } from "@/i18n/LocaleProvider";

export default function Page() {
  return (
    <>
      <LocaleProvider>
        <Portfolio />
      </LocaleProvider>
      <PersonJsonLd />
    </>
  );
}
