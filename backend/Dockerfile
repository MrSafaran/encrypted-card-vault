FROM golang:1.22-alpine AS builder

WORKDIR /app

COPY go.mod ./
RUN go mod tidy && go mod download

COPY . .
RUN go mod tidy && CGO_ENABLED=0 GOOS=linux go build -o server ./cmd/server

FROM alpine:3.20

WORKDIR /app
ENV GOPROXY=https://goproxy.io,direct
RUN apk add --no-cache ca-certificates

COPY --from=builder /app/server ./server
COPY --from=builder /app/migrations ./migrations

EXPOSE 8080

CMD ["./server"]
