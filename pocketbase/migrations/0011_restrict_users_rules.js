// Fecha a criação de contas e a troca do próprio papel em users.
// Antes: createRule "" (qualquer anônimo criava conta, inclusive role=admin) e
// updateRule "id = @request.auth.id" (o próprio usuário podia mudar o role).
// O app não tem tela de cadastro: contas são criadas por admin.
migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    users.createRule = "@request.auth.id != '' && @request.auth.role = 'admin'"
    users.updateRule =
      "@request.auth.id != '' && (@request.auth.role = 'admin' || (id = @request.auth.id && @request.body.role:isset = false))"
    app.save(users)
  },
  (app) => {
    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    users.createRule = ''
    users.updateRule = 'id = @request.auth.id'
    app.save(users)
  },
)
