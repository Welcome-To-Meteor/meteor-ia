"""Primer mensaje de WhatsApp en 5 minutos.

Antes:
  1. Tu workspace de Meteor tiene WhatsApp conectado (panel -> Canales -> WhatsApp).
  2. Creaste una key en Ajustes -> Desarrolladores, entorno live, con los scopes
     ``contacts:write`` y ``channels:send``. Una key ``met_test_`` no envía WhatsApp.
  3. Desde tu celular le escribiste «hola» a tu número de WhatsApp de negocio.
     Eso abre la ventana de 24 horas en la que WhatsApp deja responder con texto libre.

    MET_API_KEY=met_live_... MI_CELULAR=+573001234567 python examples/primer_mensaje.py
"""
import os
import sys

from meteor_ia import Met, MetError


def main() -> None:
    met = Met(os.environ["MET_API_KEY"])

    # Crea el contacto o, si ya existe con ese teléfono, lo devuelve sin cambiarlo.
    contacto = met.contacts.create(phone=os.environ["MI_CELULAR"], name="Yo")
    print("Contacto creado:" if contacto.get("created") else "Contacto existente:", contacto["id"])

    try:
        mensaje = met.contacts.send_message(contacto["id"], "Hola desde la API de Meteor IA 👋")
        print("Enviado:", mensaje)
    except MetError as err:
        if err.code == "service_window_closed":
            # No es un límite de Meteor: WhatsApp solo deja texto libre 24 h después
            # del último mensaje de la persona. Escríbele «hola» a tu número y repite,
            # o envía una plantilla aprobada (ver la guía de plantillas).
            print("La ventana de 24 h está cerrada. Escribe «hola» a tu número de negocio y vuelve a correrlo.")
            sys.exit(1)
        raise


if __name__ == "__main__":
    main()
