# Criativos com IA

Plataforma de organização e produção de vídeos curtos para anúncios, com decisões humanas em duas etapas: aprovação do roteiro e revisão final do resultado. Entre elas, autorização de custo, fila e acompanhamento da produção.

- [Estudo de caso](https://caina-portfolio-2027.vercel.app/projetos/criativos-com-ia)
- [Demonstração interativa com dados fictícios](https://caina-portfolio-2027-criativos.vercel.app/)

> Documentação técnica redigida com assistência de IA a partir da leitura do código e de evidências de teste. O código original foi inspecionado parcialmente, sem executar serviços de produção. Revisão narrativa pelo proprietário pendente.

## O problema e as decisões

Produzir muitas peças a partir de combinações de textos exige saber qual roteiro foi aprovado, quanto se pretende gastar, em que etapa cada peça está e por que uma versão foi recusada. A aprovação editorial não equivale à autorização de gasto. A entrega de um vídeo também não equivale à sua liberação para uso.

Segundo relato do proprietário, o projeto foi realizado em menos de duas semanas e uma leva de 30 criativos podia ser produzida em aproximadamente uma hora. O ganho de produtividade não foi formalmente medido; esses números são relatos, não benchmarks independentes.

## Arquitetura e fluxo

- **Interface:** Next.js, React, TypeScript e Tailwind CSS.
- **Estado:** Zustand, com tipos de domínio e transições explícitas.
- **Produção original:** scripts Python, com etapas separadas e controle de fila.
- **Demonstração:** pacote independente, estático, com dados e mídia fictícios; sem contas ou serviços pagos.

```mermaid
flowchart LR
 A[Roteiro] --> B[Aprovação humana]
 B --> C[Autorização de custo]
 C --> D[Fila de produção]
 D --> E[Etapas de mídia]
 E --> F[Revisão humana final]
 F --> G[Biblioteca e testes]
```

A produção original separa as etapas de voz, base, sincronia labial e edição. Essa estrutura é descrita por leitura, sem verificar a execução do pipeline.

## Guia de código

Na estrutura original, `plataforma/src/app/` distribui as telas e rotas do servidor; `plataforma/src/components/` contém componentes reutilizáveis; `plataforma/src/lib/` guarda regras, estado e contratos. As integrações reais não são necessárias para entender a arquitetura.

| Trecho | Responsabilidade |
|---|---|
| `src/lib/types.ts` | Contratos de roteiro, criativo, anúncio, job e autorização; evita confundir estados distintos. |
| `src/lib/store.ts`, `aprovarRoteiros` | Aprova roteiros selecionados que estão aguardando revisão e prepara jobs por formato sujeitos a autorização. |
| `src/lib/store.ts`, `avancarJob` | Atualiza etapas de uma fila; a demonstração simula esse avanço, não executa geração real. |
| `src/lib/store.ts`, `aprovarVideo` | Atualiza a revisão final do criativo selecionado e seu anúncio associado, quando existente. |
| `src/lib/alertas.ts` | Checagens de duração e estrutura do texto orientam a revisão humana; não substituem essa decisão. |

A exemplo de uma operação com roteiro, dois formatos e aprovação final, o fluxo de estado pode ser representado assim:

```text
roteiro aguardando -> aprovado
                     -> jobs aguardando autorização
                     -> etapas da fila
                     -> criativo aguardando revisão final
                     -> aprovação ou recusa
```

## Experimente a demonstração

Abra o link acima e use a identidade ilustrativa `demo` (usuário e senha). Aprove um roteiro, autorize um custo fictício, acompanhe a fila e revise o resultado. A demonstração não exige conta real e não gera voz nem vídeo. Não insira informações pessoais.

As verificações da versão demonstrativa incluíram 11/11 rotas em Chrome e Edge, jornada da aprovação até revisão final, viewport móvel e 16/16 casos de fechamento de janelas, com movimento reduzido e retorno de foco. A jornada verificada não fez chamadas externas. Isso não certifica o funcionamento integral do sistema original, a autenticação do servidor ou o pipeline de mídia.

Não há, neste momento, um procedimento de instalação limpa e execução totalmente fictícia comprovado para o repositório original. Executá-lo com credenciais pode acionar serviços pagos; para experimentar, utilize somente a versão demonstrativa.

## Segurança, direitos e limites

A separação de aprovações e custos foi identificada no código; sem auditoria e testes integrais do servidor, não alegamos segurança certificada. A demonstração utiliza mídia geométrica fictícia sem voz, rosto ou trilha de terceiros. Os papéis ilustrativos de interface não representam autorização real.

O sistema pode ser comparado conceitualmente a ferramentas de geração de mídia e de gestão de produção, mas isso não significa integração comprovada ou parceria com qualquer fornecedor.

O repositório original ainda requer revisão de dados, ativos e histórico antes de divulgação. A licença de distribuição do código não está definida. A leitura deste documento não concede permissão para redistribuir código, mídias, marcas ou fontes. As condições de terceiros permanecem aplicáveis.

## Autoria

Este texto técnico foi redigido com assistência de IA a partir de evidências do projeto. O histórico registra coautoria de IA; os detalhes narrativos da contribuição, motivações e resultados devem ser confirmados pelo proprietário.

## Cópia pública de código-fonte (R5)

Este recorte reúne arquivos de interface e tipos de origem, estado e fixtures fictícias, sete módulos de servidor derivados do original com barreira imutável, e nove excertos de funções Python puras. É uma seleção sanitizada de código-fonte, não uma cópia operacional de produção. Não contém todo o pipeline, mídia, modelos, registros de clientes, credenciais ou histórico Git. O repositório operacional original permanece separado e privado; a demonstração pública vinculada acima é outro pacote.

**Servidor intencionalmente inerte:** os handlers HTTP e middleware retornam 503 antes de qualquer operação ou autenticação; a derivação de token também permanece bloqueada. A função de bloqueio retorna sempre verdadeiro, sem override por configuração ou requisição. As estruturas de autenticação, fila, arquivos, stream e integração foram preservadas atrás da barreira, com caminhos, identificadores e textos operacionais neutralizados. Não remova a barreira para experimentar. As rotas não foram invocadas nesta validação.

**Verificação em ambiente privado:** Next.js e ESLint Config Next foram atualizados para 15.5.31, versão corrigida indicada no aviso oficial de dezembro de 2026. O lock foi preservado salvo as atualizações de dependências necessárias. A instalação offline foi feita sem scripts de lifecycle; 336 pacotes foram verificados contra os hashes de integridade do lock e seis dependências incorporadas tiveram seus arquivos conferidos contra o pacote-pai. A análise TypeScript sem emissão passou; o build do Next.js compilou com sucesso e gerou 15 páginas estáticas, além das cinco rotas dinâmicas declaradas. Foram realizadas 17 verificações sintéticas em nove excertos Python puros, sem executar o pipeline. Uma revisão estática independente confirmou 11 handlers/middleware com barreira antes do corpo, o bloqueio da derivação de token e ausência de chamadas diretas de I/O no topo do código revisado. O guard de rede Node não detectou tentativas; não constitui isolamento total do sistema operacional.

**Limites de execução:** o build privado não comprova a execução de geração de mídia, autenticação real, chamadas de API, integrações, segurança de produção ou viabilidade do pipeline integral. A ferramenta de compilação inferiu um lockfile do workspace-pai; a revisão dos caminhos de tracing identificou apenas uma referência de metadados do pacote-pai. Nenhum artefato server/runtime ou cache é distribuído aqui. O build inclui apenas evidência de compilação em ambiente isolado. As verificações anteriores dos helpers de interface também não substituem testes integrados.

**Comandos:** o recorte contém os manifestos para análise de dependências e reprodução em ambiente isolado por quem tenha autorização, usando instalação sem scripts. Não configure credenciais reais, não execute a geração e não habilite os handlers desta edição. A demonstração pública é a via adequada para testar a interação; não confunda excertos de Python com o pipeline integral.

O projeto não tem licença de distribuição definida. O acesso ao código-fonte não concede licença de reutilização ou redistribuição, nem direitos sobre mídia, marcas, fontes ou outros ativos de terceiros. A documentação técnica foi redigida com assistência de IA e os relatos de autoria e resultados continuam atribuídos ao proprietário, sem transformar estimativas em métricas medidas.
