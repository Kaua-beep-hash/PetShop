# BRD — Documento de Requisitos de Negócio
**Sistema:** Pawfect Care — gestão de clientes, pets e agendamento de serviços

## 1. Contexto
Pet shops de pequeno porte costumam controlar clientes e horários em cadernos ou planilhas. Isso causa agendamentos duplicados, perda de histórico e dificuldade de saber quais pets e tutores já foram atendidos.

## 2. Problema
- Dois atendimentos marcados para o mesmo pet no mesmo horário.
- Dados de tutores e pets dispersos, sem padrão.
- Sem controle de quem pode alterar ou excluir informações.
- Sem visão do catálogo de serviços (preço e duração).

## 3. Objetivos de negócio
| ID | Objetivo | Indicador de sucesso |
|---|---|---|
| OBJ-01 | Centralizar cadastro de tutores e pets | 100% dos atendimentos ligados a um pet cadastrado |
| OBJ-02 | Eliminar conflitos de agenda | 0 agendamentos sobrepostos para o mesmo pet |
| OBJ-03 | Padronizar o catálogo de serviços | Todo agendamento vinculado a um serviço com preço e duração |
| OBJ-04 | Controlar acesso às informações | Apenas usuários autenticados operam o sistema; exclusões restritas ao administrador |

## 4. Partes interessadas
| Papel | Interesse |
|---|---|
| Proprietário (Admin) | Controle total, catálogo de serviços, exclusões |
| Atendente | Cadastrar tutores/pets e agendar atendimentos |
| Tutor (cliente) | Ter o atendimento do seu pet registrado e sem conflitos |

## 5. Escopo
**Inclui:** autenticação, cadastro de tutores, pets, serviços e agendamentos (CRUD completo), cancelamento e conclusão de atendimentos, documentação da API.
**Não inclui (nesta versão):** pagamento, notificações por e-mail/WhatsApp, front-end completo, controle de estoque.

## 6. Regras de negócio
| ID | Regra |
|---|---|
| RN-01 | Todo pet pertence a exatamente um tutor. |
| RN-02 | Um agendamento só pode ser criado para data/hora futura. |
| RN-03 | O término do agendamento é início + duração do serviço. |
| RN-04 | Um pet não pode ter dois agendamentos ativos com horários sobrepostos; agendamento cancelado libera o horário. |
| RN-05 | Serviço inativo não pode ser agendado. |
| RN-06 | Apenas agendamentos com status Scheduled podem ser alterados, cancelados ou concluídos. |
| RN-07 | Tutor com pets, pet com agendamentos e serviço com agendamentos não podem ser excluídos. |
| RN-08 | O primeiro usuário do sistema é Admin; os demais são Attendant e só podem ser criados por um Admin. |
| RN-09 | Somente Admin pode excluir registros e gerenciar o catálogo de serviços. |
| RN-10 | A data de nascimento do pet não pode estar no futuro. |
| RN-11 | E-mail de usuário é único. |

## 7. Premissas e restrições
- O sistema roda em servidor próprio ou nuvem, com banco PostgreSQL em container.
- O acesso é feito por um front-end ou cliente HTTP via API REST.
- Horários são armazenados em UTC.
