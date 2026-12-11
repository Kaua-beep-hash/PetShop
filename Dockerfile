# ---- build ----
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
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
USER $APP_UID
ENTRYPOINT ["dotnet", "PetShop.Api.dll"]
