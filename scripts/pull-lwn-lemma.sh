#!/usr/bin/env zsh
LEMMA=$1
PART_OF_SPEECH=${2:+/$2}
TAG=${3:+/$3}

LWD_URL="https://latinwordnet.exeter.ac.uk/api/lemmas/"
QUERY_URL="${LWD_URL}${LEMMA}${PART_OF_SPEECH}${TAG}"
echo  $(curl -sS --location $QUERY_URL | jq -r '.results[] |  {lemma, pos, morpho, uri}')

