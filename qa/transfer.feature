Feature: Transferencias entre usuarios
  Como usuario de la billetera
  Quiero transferir dinero a otro usuario
  Para enviarle fondos sin utilizar efectivo

  # Escenarios seleccionados por riesgo. Las pruebas están en
  # qa/automated-tests/test/transfer.test.js (ver assessment.md, sección 4).
  #
  # Fixture de la API mock: Alicia (USR-001) S/ 1500.00 · Bruno (USR-002) S/ 200.00

  Background:
    Given Alicia tiene un saldo de S/ 1500.00
    And Bruno tiene un saldo de S/ 200.00

  @escenario:E1 @requisito:REQ-005 @requisito:REQ-006 @prueba:T1
  Scenario: Una transferencia con saldo suficiente mueve el monto exacto y deja comprobante
    # REQ-006 dice "mostrar un comprobante" con identificador, fecha, monto y
    # destinatario. Se verifican los datos que lo alimentan, no su presentación:
    # el contrato no modela ningún comprobante como entidad propia.
    When Alicia confirma una transferencia de S/ 50.00 a Bruno
    Then la transferencia queda registrada
    And el saldo de Alicia es S/ 1450.00
    And el saldo de Bruno es S/ 250.00
    And los datos del comprobante identifican la operación, su fecha, el monto y al destinatario

  @escenario:E2 @requisito:REQ-004 @hallazgo:H-01 @prueba:T2 @supuesto:ST-001
  Scenario: El saldo insuficiente se rechaza como error de negocio
    # ST-001 (supuesto temporal, no regla aprobada): se representa con 409
    # INSUFFICIENT_BALANCE. Un reintento no puede cambiar el resultado, por lo que
    # no debe representarse como fallo del servidor.
    When Alicia intenta transferir S/ 2000.00 a Bruno
    Then la operación se rechaza con el código de negocio "INSUFFICIENT_BALANCE"
    And el rechazo no se presenta como un fallo del servicio
    And el saldo de Alicia permanece en S/ 1500.00
    And el saldo de Bruno permanece en S/ 200.00

  @escenario:E3 @requisito:REQ-002 @hallazgo:H-04 @prueba:T3
  Scenario Outline: Un monto que no representa dinero transferible se rechaza
    # Cero no es una transferencia: no mueve dinero, pero generaría comprobante
    # y notificación a ambas partes.
    When Alicia intenta transferir <monto> a Bruno
    Then la solicitud se rechaza como inválida
    And ningún saldo se modifica

    Examples:
      | monto            | partición                  |
      | S/ -1.00         | negativo                   |
      | "100"            | tipo no numérico           |
      | S/ 0.00          | cero, sin valor económico  |

  @escenario:E4 @requisito:REQ-011 @requisito:REQ-004 @hallazgo:H-02 @prueba:T4
  Scenario: Una confirmación reenviada no duplica el movimiento de dinero
    # Garantías de dinero: idempotencia (REQ-011, clarificación P-03) y
    # atomicidad (REQ-004). El plan delega la concurrencia en el cliente
    # ("la aplicación deshabilitará el botón"), pero el botón no interviene en un
    # reintento automático, que es la fuente real de reenvíos.
    When la confirmación de una transferencia de S/ 1000.00 de Alicia a Bruno se reenvía como la misma operación
    Then solo existe una transferencia
    And el dinero se mueve una sola vez
    And el saldo de Alicia nunca queda por debajo de S/ 0.00
    And la suma de los saldos de Alicia y Bruno se conserva

  @escenario:E5 @requisito:REQ-009 @nfr:NFR-003 @prueba:T5
  Scenario: Una sesión expirada impide transferir
    Given la sesión de Alicia ha expirado
    When Alicia intenta transferir S/ 50.00 a Bruno
    Then la operación se rechaza por sesión inválida
    And ningún saldo se modifica
