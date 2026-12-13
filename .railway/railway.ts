// Infraestructura de FlowSync en Railway.
// Formato: https://docs.railway.com/infrastructure-as-code/reference
//
// Los valores marcados con `preserve()` no se escriben aquí: viven en Railway.
import {
  defineRailway,
  github,
  image,
  preserve,
  project,
  service,
  volume,
} from "railway/iac";

// Quien despliegue desde su fork cambia solo esta línea.
const REPO = "manuelvalino/flowsync-ai4devs-s13-start";

export default defineRailway(() => {
  // Los valores que Railway le puso al crearlo. Si no se declaran, `plan` los
  // trata como un cambio destructivo (quiere dejarlos en null).
  const dbData = volume("db-data", { region: "iad", sizeMB: 500 });

  const db = service("db", {
    // La misma imagen que compose.yaml, no la plantilla de Postgres de Railway.
    source: image("pgvector/pgvector:pg17"),
    volumeMounts: { "/var/lib/postgresql/data": dbData },
    env: {
      POSTGRES_USER: "flowsync",
      POSTGRES_DB: "flowsync",
      POSTGRES_PASSWORD: preserve(),
      // Un volumen recién creado trae `lost+found`, e initdb se niega a usar un
      // directorio que no esté vacío: los datos van en un subdirectorio.
      PGDATA: "/var/lib/postgresql/data/pgdata",
    },
  });

  const api = service("api", {
    // En backend/ está el Dockerfile. La rama es `pipeline-mvl` mientras el
    // trabajo no esté en `main`.
    source: github(REPO, { branch: "pipeline-mvl", rootDirectory: "backend" }),
    healthcheck: "/",
    // Si sale con error, Railway no sigue con el despliegue. `--force` es lo que
    // permite migrar con NODE_ENV=production sin confirmación.
    preDeploy: "node ace migration:run --force",
    env: {
      NODE_ENV: "production",
      PORT: "3333",
      HOST: "0.0.0.0",
      LOG_LEVEL: "info",
      SESSION_DRIVER: "cookie",

      DB_HOST: db.env.RAILWAY_PRIVATE_DOMAIN,
      DB_PORT: "5432",
      DB_USER: db.env.POSTGRES_USER,
      DB_DATABASE: db.env.POSTGRES_DB,
      DB_PASSWORD: db.env.POSTGRES_PASSWORD,

      APP_URL: preserve(),
      APP_KEY: preserve(),
    },
  });

  return project("flowsync", {
    resources: [db, dbData, api],
  });
});
