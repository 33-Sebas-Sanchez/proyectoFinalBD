FROM docker.io/library/postgres:18-alpine

COPY catalogo_terceros /opt/pixecodex-sql/catalogo_terceros
COPY compras_abastecimiento /opt/pixecodex-sql/compras_abastecimiento
COPY inventarios_transferencias /opt/pixecodex-sql/inventarios_transferencias
COPY ventas_pagos /opt/pixecodex-sql/ventas_pagos
COPY identidad_accesos /opt/pixecodex-sql/identidad_accesos
COPY reportes /opt/pixecodex-sql/reportes
COPY docker-init-db.sh /docker-entrypoint-initdb.d/01-init-pixecodex.sh

# Normaliza saltos de línea (CRLF -> LF) para builds desde Windows.
RUN find /opt/pixecodex-sql -type f -name '*.sql' -exec sed -i 's/\r$//' {} + && \
    sed -i 's/\r$//' /docker-entrypoint-initdb.d/01-init-pixecodex.sh && \
    chmod +x /docker-entrypoint-initdb.d/01-init-pixecodex.sh
