FROM postgres:17-bookworm
ARG TARGETARCH
ADD --checksum=sha256:4c339c178a7396b4076fb1eb5ffe3430bafd3d5f92fb6c917ad49860237db6c9 https://github.com/supabase/pg_jsonschema/releases/download/v0.3.4/pg_jsonschema-v0.3.4-pg17-amd64-linux-gnu.deb /tmp/amd64.deb
ADD --checksum=sha256:312f3b6b7b0e9f4d55c1ecd7b16c774da62482869e64745594b8c0f8af753414 https://github.com/supabase/pg_jsonschema/releases/download/v0.3.4/pg_jsonschema-v0.3.4-pg17-arm64-linux-gnu.deb /tmp/arm64.deb
RUN dpkg -i "/tmp/${TARGETARCH}.deb" && rm /tmp/amd64.deb /tmp/arm64.deb
