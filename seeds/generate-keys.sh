#!/usr/bin/env sh
set -eu

mkdir -p keys

openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out keys/private.pem
openssl rsa -pubout -in keys/private.pem -out keys/public.pem

chmod 600 keys/private.pem
chmod 644 keys/public.pem

echo "RSA-2048 key pair generated in keys/"
