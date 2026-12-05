// Start Dev Inventor: student website on PORT, admin panel at /admin (or on ADMIN_PORT).
const { createApps, loadConfig } = require("./app");

const config = loadConfig();
const { student, admin } = createApps(config);

const s = student.listen(config.port, () => {
  console.log(`Dev Inventor student website: http://localhost:${config.port}/`);
  if (!admin) console.log(`Dev Inventor admin panel:     http://localhost:${config.port}/admin/`);
});
s.requestTimeout = 0; // allow long video uploads
if (admin) {
  const a = admin.listen(config.adminPort, () => console.log(`Dev Inventor admin panel:     http://localhost:${config.adminPort}/`));
  a.requestTimeout = 0;
}
