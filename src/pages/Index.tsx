import { Helmet } from 'react-helmet-async';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import HeroSection from '@/components/home/HeroSection';
import ServiciosStrip from '@/components/home/ServiciosStrip';
import PropertiesSection from '@/components/home/PropertiesSection';
import FinanciamientoSection from '@/components/home/FinanciamientoSection';
import AnabelImmersive from '@/components/home/AnabelImmersive';
import SmartSearchCTA from '@/components/home/SmartSearchCTA';

const Index = () => {
  return (
    <>
      <Helmet>
        <title>Nautilus Bienes Raices | Laura Julieta Santos - Saltillo, Coahuila</title>
        <meta
          name="description"
          content="Nautilus Bienes Raices, asesora inmobiliaria en Saltillo. Compra, preventa y renta con financiamiento Infonavit, Cofinavit y Fovissste."
        />
      </Helmet>

      <Navbar />

      <main>
        <HeroSection />
        <ServiciosStrip />
        <PropertiesSection />
        <FinanciamientoSection />
        <AnabelImmersive />
        <SmartSearchCTA />
      </main>

      <Footer />
    </>
  );
};

export default Index;
