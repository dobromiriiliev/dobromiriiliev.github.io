"""Short explanations of ideas and where they appear in the public work.
The examples are connections across a portfolio, not lists of assignments.
Each row contains a term, a concrete explanation and one or more project IDs.
"""

from fieldnotes import EXAMPLES

NOTES = {
    "cs1331": """
Objects and state | A browser control can hold a label, a role and the action available in the current view. | pilot
Encapsulation | A recording pair can keep track of its own two inputs so the importer can handle it as a unit. | capture
Interfaces | Different controls can expose the same operation, even when the browser handles each click differently. | pilot
Polymorphism | An expression can be a literal or a composite operation. A compiler can visit both through a common abstraction. | helix
Composition | A syntax tree builds larger expressions by nesting smaller expressions. | helix
""",
    "cs1332": """
Syntax trees | The parent of two operands records the operation that combines them. Tree traversal recovers the order of evaluation. | helix
Keyed lookups | A chunk identifier leads the coordinator to a list of machines that hold a replica. | atlasfs
Graph adjacency | Neighbors of a question are the prompts connected to it by meaning. | soundings
Text indexing | Keeping a match tied to its line number makes it possible to return to the surrounding source. | lens
Traversal | Visiting a tree or following a path through related questions both require deciding which link to visit next. | helix soundings
""",
    "cs2340": """
Separation of concerns | Preparing a patch and granting it permission to change files are distinct operations. | relay
Event handling | A search result becomes an action when the user selects an item in the launcher. | central pilot
Adapters | An importer translates a pair of media files into a representation the editor understands. | capture
Feedback loops | A fresh view after a browser action lets the next decision use the updated state. | pilot
Workflow design | Keeping audience measurements close to editing decisions makes the next cut easier to evaluate. | dobi capture
""",
    "cs2110": """
Instruction selection | A compiler turns a simplified representation into instructions that can execute. | helix
Shared memory | Two processes can exchange data through a region they both map into their address spaces. | relayipc
Synchronization | A reader–writer lock allows concurrent reads while giving a writer exclusive access to one chunk. | atlasfs
Processor parallelism | The same batch job can have very different resource needs on a CPU and a GPU. | makerspace
Data movement | Pipes and shared buffers differ in how the bytes get from the sender to the receiver. | relayipc
""",
    "math2106": """
Invariants | An elementary row operation changes the equations while preserving the set of solutions. | companion
Contradiction | A partial placement can be discarded as soon as it would force a clue to be false. | shadowboxing
Equivalence | Reversing a row operation explains why neither system can gain or lose solutions. | companion
Case analysis | Splitting the remaining possibilities into cases can reveal which choices violate a rule. | shadowboxing
""",
    "cs2051": """
Propositions | A statement about a grid cell becomes a condition that a solver must satisfy. | shadowboxing
Conjunction | The solution must satisfy every clue at once. Passing each clue in isolation is insufficient. | shadowboxing
Graph paths | A sequence of legal moves becomes a walk through a graph of protein configurations. | folding
Reachability | Two configurations are connected if some sequence of allowed steps leads from one to the other. | folding
""",
    "math3012": """
Enumeration | Listing the legal placements on a lattice makes it possible to compare the energies of different configurations. | folding
Counting paths | Two distinct sequences of moves can reach the same final shape. Counting paths and counting shapes answer different questions. | folding
Restricted arrangements | A placement that consumes a cell limits which placements can coexist with it. | shadowboxing
Search space | With hundreds of cells, even a few choices per cell produce more combinations than direct trial can handle. | shadowboxing folding
""",
    "cs3510": """
Information gain | Rank measurements by the expected reduction in uncertainty about the unknown parameter. | qscope
Nearest neighbors | Find document vectors close to the query, then compare the returned results across search backends. | ibm
Pruning | Rule out an entire family of placements when a partial assignment already contradicts a clue. | shadowboxing
Ranking | Return the most relevant passages first when only a limited amount of text will fit. | lens
Cost and quality | A retrieval benchmark compares the useful results returned for the work spent searching. | ibm lens
""",
    "engl1102": """
Technical argument | Connect a claim about a swimming mechanism to the observations, model and prototype that support it. | zebrafish
Visual explanation | Showing one row operation at a time lets the reader follow what changed and what stayed fixed. | companion
Sequence | The order of shots determines when the viewer has enough information to understand the result. | dobi
Audience | A diagram can introduce a mathematical idea before the notation needed to describe it precisely. | companion dobi
""",
    "ling2100": """
Syntax | A grammar describes which combinations of tokens constitute a valid expression. | helix
Semantics | A syntactically valid expression can still have an invalid meaning, which calls for a separate check. | helix
Paraphrase | Questions with different wording can ask for the same information. Their relation becomes an edge in the study graph. | soundings
Ambiguity | Shared vocabulary alone can connect unrelated prompts. Their surrounding context helps distinguish the intended meaning. | soundings
""",
    "ml2500": """
Perspective | A first-time participant and a professional developer can leave the same discussion with different questions. | club
Shared vocabulary | A lab explanation starts with the physical observation students can all see before introducing specialist terms. | physics-ta
Community norms | A student event gives newcomers a place to learn how developers discuss and contribute to projects. | club
Communication across groups | Asking someone to describe an experiment in their own words can uncover assumptions that were implicit in the instructions. | physics-ta
""",
    "math1554": """
Row reduction | Elementary operations simplify a system of equations without changing its solutions. | companion
Span and basis | The columns of a matrix describe which outputs can be reached by varying the inputs. | companion
Vector similarity | Turning a query and a document into vectors makes their relative distance useful for search. | ibm
Tensor contraction | Summing over a shared index connects two factors in a tensor network. Matrix multiplication is a familiar example. | spectroscopy
Feature spaces | Measurements from different regions of the brain can become coordinates of a model input. | rahnev
""",
    "cs2740": """
Representation | Express a change in a physical system as a finite set of candidate parameters that a program can compare. | qscope
Model evaluation | Run the model for each candidate to predict what an experiment might measure. | qscope spectroscopy
Numerical reproducibility | Fix the inputs and random seed to make differences between hardware runs easier to isolate. | sandia
Factorization | A tensor network represents a large object through a collection of smaller connected factors. | spectroscopy
""",
    "math2551": """
Parametric curves | A moving point traces a curve as one parameter varies. Its velocity gives the tangent direction. | soundings-math
Surfaces | A pair of input coordinates determines a position on an animated surface. | soundings-math
Directional change | A saddle point can rise along one direction and fall along another. Two moving traces make the contrast visible. | soundings-math
Vector fields | Assigning a velocity vector to each location describes how water moves around a hull. | zebrafish
""",
    "math2552": """
Initial conditions | Position and velocity at the start of an experiment help determine its later trajectory. | physics-ta
Rate equations | Acceleration describes how quickly velocity changes as forces act on an object. | physics-ta
Coupled dynamics | Motion of a body changes the surrounding water, which in turn applies forces to the body. | zebrafish
Numerical time steps | Repeatedly advancing a model by a small time interval approximates a continuous motion. | zebrafish
""",
    "phys2211": """
Kinematics | A position trace over time gives an experimental way to estimate velocity and acceleration. | physics-ta
Force balance | The net force determines the acceleration. A physical prototype makes the effect of water resistance visible. | zebrafish physics-ta
Momentum | Pushing water in one direction transfers momentum and can move a swimming robot in the other direction. | zebrafish
Experimental error | A measured trajectory and a predicted one can differ because of uncertainty in the starting conditions. | physics-ta
""",
    "apph1040": """
Tissue structure | A digital tissue image contains regions with different structures that can be identified before classification. | emory
Physiological signals | Functional MRI measures changes associated with blood oxygenation, providing an indirect view of brain activity. | rahnev
Measurement limits | An image or scan captures only some properties of the underlying biological system. The interpretation depends on the measurement. | emory rahnev
Classification | Assigning labels to regions of tissue is a separate task from locating their boundaries. | emory
""",
    "math3740": """
Bayesian updating | Multiply each hypothesis weight by the likelihood of an observation, then normalize the weights. | qscope
Random sampling | The seed controls the random sequence. Reusing it makes a simulation comparison repeatable. | sandia
Run-to-run variance | Measure ordinary variation before treating a change in radar output as a regression. | radar
Backtesting | Evaluate a strategy against historical option prices and keep track of which dates contributed to the result. | bloomberg
Prediction uncertainty | A model score and a predicted label carry different amounts of information about a tissue region. | emory
Conditional rates | Retention at one moment and the fraction who remain from that moment to the next use different denominators. | dobi
""",
    "ece1100": """
Actuation | A motor command is the link between a control program and the physical movement of the robot. | zebrafish
Rapid prototyping | A printed hull gives the team a physical geometry to compare with the simulated one. | zebrafish
Hardware selection | Parallel workloads can require different processor and memory resources than serial jobs. | makerspace
Integration testing | Test how the controller, motors and hull work together after checking the components individually. | zebrafish
""",
    "pubp1142": """
Division of labor | A hackathon team can separate simulation from inference by agreeing on the predictions one side supplies to the other. | qscope
Coordination | Organizing an event requires matching what invited engineers can offer with what the students want to learn. | club
Shared models | A common picture of the hull connects the water simulation with the manufacturing decisions. | zebrafish
Handoffs | A prediction table gives teammates an explicit way to pass simulation results into a decision rule. | qscope
""",
    "vip2601": """
Resource planning | A batch job specifies the compute resources that a shared scheduler must reserve. | makerspace
Repeatable workflows | Scripts encode the sequence of steps needed to rerun a scientific calculation. | sandia
Continuous integration | A numerical check in a build pipeline gives the team a consistent signal when results change. | radar
Experimental controls | Keeping job inputs and run settings comparable makes results useful to other members of a team. | makerspace radar
""",
}


def attach(courses):
    assert set(courses) == set(NOTES)
    for key, course in courses.items():
        topics = []
        for n, line in enumerate(NOTES[key].strip().splitlines()):
            title, idea, examples = (s.strip() for s in line.split("|"))
            topics.append(
                dict(
                    id=f"{key}-{n+1}",
                    title=title,
                    idea=idea,
                    worked=EXAMPLES[key][title],
                    examples=examples.split(),
                )
            )
        assert {i for t in topics for i in t["examples"]} == set(
            course["examples"]
        ), key
        assert {t["title"] for t in topics} == set(EXAMPLES[key])
        course["topics"] = topics
