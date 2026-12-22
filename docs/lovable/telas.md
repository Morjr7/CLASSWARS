# Prompt para o Lovable: telas (só o que depende do banco)

1. Criar no banco a escola "ADMINISTRADOR" com `network = 'equipe'` e garantir que `schools.network` seja retornado nas consultas de escola. O front já mostra o selo "EQUIPE CLASSWARS" quando `network === 'equipe'`.
2. Opcional: incluir `schoolNetwork` no payload dos jogadores da partida online. Hoje a faixa do jogador detecta a escola da equipe pelo nome "ADMINISTRADOR".
3. Opcional: guardar no ranking a posição anterior (`previous_position`). Hoje as setas de subiu/desceu comparam com a última visita salva no aparelho.
