# build 
FROM node:24-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# build go server
FROM golang:1.27-alpine AS backend
WORKDIR /app/backend
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/ ./
RUN CGO_ENABLED=0 go build -o /server ./cmd/api

#small image that runs
FROM alpine:3.22
RUN apk add --no-cache ca-certificates
COPY --from=backend /server /server
COPY --from=frontend /app/frontend/dist /static
ENV STATIC_DIR=/static
ENV GIN_MODE=release
EXPOSE 8081
CMD ["/server"]
