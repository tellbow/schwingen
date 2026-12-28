# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183
# The download runs natively; only the binary goes into the target image.
FROM --platform=$BUILDPLATFORM alpine:3.25@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e AS download

ARG PB_VERSION=0.43.3
ARG TARGETARCH

RUN apk add --no-cache unzip wget

# Download PocketBase for the target architecture
RUN set -eux; \
    case "${TARGETARCH}" in \
        amd64) PB_ARCH="linux_amd64" ;; \
        arm64) PB_ARCH="linux_arm64" ;; \
        *) echo "Unsupported arch: ${TARGETARCH}" && exit 1 ;; \
    esac; \
    wget -qO /tmp/pocketbase.zip \
        "https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_${PB_ARCH}.zip" && \
    unzip /tmp/pocketbase.zip pocketbase -d /pb && \
    rm /tmp/pocketbase.zip && \
    chmod +x /pb/pocketbase

FROM alpine:3.25@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e

RUN apk add --no-cache ca-certificates wget

COPY --from=download /pb/pocketbase /pb/pocketbase
COPY pb_migrations /pb/pb_migrations

VOLUME ["/pb/pb_data"]

EXPOSE 8090

ENTRYPOINT ["/pb/pocketbase", "serve"]
CMD ["--http=0.0.0.0:8090", "--dir=/pb/pb_data", "--migrationsDir=/pb/pb_migrations", "--encryptionEnv=PB_ENCRYPTION_KEY"]
