import React from "react";
import Contact from "./components/Contact";

export default function ContactPage() {
  return (
    <div className="landing-page landing-page--contact">
      <Contact />
      <section className="container py-5" style={{ maxWidth: 850 }}>
        <h2>Horario de atención</h2>
        <p>De lunes a viernes de 8:00 a. m. a 5:00 p. m. y sábados de 9:00 a. m. a 2:00 p. m. (hora de Acapulco, Guerrero).</p>
        <h2>Preguntas frecuentes</h2>
        <h3 className="h5">¿Puedo pedir asesoría desde otra ciudad?</h3>
        <p>Atendemos a negocios en México desde Acapulco. Puedes <a href="https://wa.me/527442188925">escribirnos por WhatsApp</a> o llamar al <a href="tel:+527442188925">+52 (744) 218 8925</a>.</p>
        <h3 className="h5">¿Qué información necesitan para recomendarme un plan?</h3>
        <p>Cuéntanos qué vendes, cuántas sucursales tienes y si necesitas vender en línea, en mostrador o por ambos canales. Puedes <a href="/services">comparar los planes</a> antes de escribirnos.</p>
      </section>
    </div>
  );
}
