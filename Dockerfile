# ---- interface React (frontend/) ----
FROM node:22-alpine AS web
WORKDIR /fe
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# VITE_API_URL vazio = a interface chama a API na mesma origem (mesma porta 8080).
RUN VITE_API_URL= npm run build

# ---- build da API ----
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY Directory.Build.props ./
COPY src/PetShop.Domain/PetShop.Domain.csproj src/PetShop.Domain/
COPY src/PetShop.Application/PetShop.Application.csproj src/PetShop.Application/
COPY src/PetShop.Infrastructure/PetShop.Infrastructure.csproj src/PetShop.Infrastructure/
COPY src/PetShop.Api/PetShop.Api.csproj src/PetShop.Api/
RUN dotnet restore src/PetShop.Api/PetShop.Api.csproj
COPY src/ src/
RUN dotnet publish src/PetShop.Api/PetShop.Api.csproj -c Release -o /app/publish --no-restore

# ---- runtime ----
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
# A API serve a interface compilada (pasta wwwroot); sem Node em produção.
COPY --from=web /fe/dist ./wwwroot
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
USER $APP_UID
ENTRYPOINT ["dotnet", "PetShop.Api.dll"]
