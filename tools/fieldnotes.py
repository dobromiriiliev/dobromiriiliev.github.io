"""Worked examples and public explanations for the portfolio."""

# Each entry extends the introductory project summary in the catalog.
# Keep the compact summary in the indices and the derivation on the project.
DETAILS = {
    "qscope": (
        "Localizing a change in the Hamiltonian",
        "The model I started with consists of four qubits and three nearest-neighbor ZZ couplings. If one of the three couplings changes, I have two questions to answer. Which one changed, and by how much? I simulated 20 possible nonzero changes for each location. This gave me 60 candidate Hamiltonians.",
        "At each step I have a choice of 98 experiments. I use the current probabilities of the 60 candidates to determine which experiment would tell me the most about the location. Once I have enough evidence for one location, I can use the same simulations to estimate the change in that coupling. Our team won the Georgia Tech Quantum Hackathon.",
    ),
    "spectroscopy": (
        "Relating the structure to the spectrum",
        "Two molecules can have very similar structures. In order to distinguish them computationally, I want to know which differences in their structure would produce a measurable difference in their spectra. For example, if two predicted peaks occur at almost the same frequency, finding that peak alone would give me very little information about which compound I was looking at.",
        "I use tensor networks to represent the system in terms of smaller, connected tensors. The connections specify which indices I need to sum over in a calculation. This gives me a way of working from a model of the molecule to a predicted signature that I can compare across compounds.",
    ),
    "radar": (
        "How much should the output change?",
        "If I run a stochastic simulation twice with the same parameters, I can get two different results. This creates an issue when I am testing a change to the code. A difference in the output could be due to the change I made, or it could be a difference I would have seen by rerunning the original simulation.",
        "I integrated numerical regression tests into the build process and examined the variation between runs. I also automated performance checks. These answer a separate question. A change can preserve the behavior of a simulation and still increase the time it takes to run.",
    ),
    "zebrafish": (
        "Connecting the model to the submersible",
        "After studying the neurological activity of zebrafish, we wanted to determine how we could use the timing of that activity to control a propulsion system. We grouped synaptic events by the time at which they occurred and used the number of events within a given interval to vary motor speed through ROS.",
        "At the same time we had to consider the geometry of the submersible. We used MATLAB to simulate the flow of water around the hull and 3D printed the design. I worked on this project with Anish Goyal and Ricardo Guardado. We documented the model and prototype in our IEEE Underwater Technology paper.",
    ),
    "helix": (
        "Where the compiler can simplify an expression",
        "Consider the expression 2 + 3 × 4. The multiplication has to take place before the addition. I represent this by putting the multiplication below the addition in the abstract syntax tree. After parsing the program I check the meaning of the expressions and translate them into an intermediate representation.",
        "At this point I can evaluate 3 × 4, substitute 12 and simplify the entire expression to 14. I implemented constant folding, constant propagation and dead-code elimination. The distinction between these passes becomes important when the result of one expression is used several statements later.",
    ),
    "atlasfs": (
        "Reading a chunk after a missed heartbeat",
        "I split a file into chunks so that I can keep copies of a given chunk on different storage nodes. The coordinator maintains the location of each copy. If a node stops sending heartbeats, I can use that same information to retry the request on another node that has the chunk.",
        "The unit of synchronization is also a chunk. Two clients can read the same chunk concurrently. A writer needs exclusive access to that chunk, but a write to a different chunk can proceed independently. Replication determines where I can send a read. The lock determines when an operation can proceed.",
    ),
    "relayipc": (
        "What the two processes share",
        "After starting a child process with fork and exec, I need a way to pass information between the two programs. With a pipe I can write a sequence of bytes on one end and read it on the other. With shared memory both programs have access to the same region, so I also need to specify when the data is ready to be read.",
        "I used semaphores to coordinate access to the shared region and implemented communication using Unix-domain sockets as well. The lifetime of a file descriptor matters here. For example, a reader on a pipe can keep waiting for input if another process still has an unused copy of the write end open.",
    ),
    "makerspace": (
        "Specifying the resources for an experiment",
        "When I submit a program to a shared cluster, the program itself only describes part of the experiment. I also need to specify where it can run and which resources it requires. Requesting a GPU for a program that only runs on the CPU would reserve hardware the program never uses.",
        "As part of Georgia Tech’s VIP program, I wrote Slurm job scripts for CPU and GPU workloads. Keeping the resource request and the commands together in the script makes it possible to see which conditions were used for a particular run and repeat them.",
    ),
    "ibm": (
        "Following a table through a retrieval pipeline",
        "A table in a PDF can give a very different answer depending on whether a number stays associated with its column heading. Before I could compare search results, I needed a way to represent the information in the original document. I used Docling to extract text and tables and divided the output into chunks.",
        "I then compared FAISS and Qdrant for retrieval over document embeddings. If a passage is missing from the results, it helps to go back through the pipeline. Was the passage extracted correctly? Did the relevant information stay in the same chunk? Only then can I isolate the search step. I also integrated more than ten REST APIs and packaged the pipeline with Docker.",
    ),
    "emory": (
        "Locating and classifying a region of tissue",
        "In a whole-slide image, identifying the boundary of a region and assigning a label to that region are two separate problems. If I include part of a neighboring region in the boundary, I change the input to the classifier even if the classifier stays exactly the same.",
        "I used Python and paquo to connect the workflow to QuPath. A pretrained U-Net produced the segmentation, and a pretrained DenseNet classified the regions of interest. Keeping those steps separate made it possible to inspect the region associated with a classification.",
    ),
    "rahnev": (
        "Representing a measurement of brain activity",
        "Functional MRI gives a spatial pattern of measurements associated with changes in blood oxygenation. To use a pattern as an input to a model, I have to consider what each value represents and which locations in one observation correspond to those in another.",
        "My work in the Rahnev Lab involved deep learning methods for analyzing fMRI data in the context of noninvasive brain–computer interfaces. The distinction between the measured signal and the underlying activity is important when interpreting what a model can learn from a scan.",
    ),
    "soundings": (
        "Connecting questions that use different terms",
        "How can I tell if a system of equations has a solution? Is the vector on the right-hand side in the span of the columns? These are two ways of asking the same question. Searching my notes for the word “solution” could easily leave out the second one.",
        "I built Soundings so I could start with a question, look at the questions connected to it in three dimensions and practice them together. I also added voice input and on-screen text recognition to the Mac interface so I could bring a question into the same workflow while studying.",
    ),
    "relay": (
        "From a question to a proposed change",
        "When I ask for a change to a program, I want to be able to inspect exactly which lines would change. I built Relay to collect the relevant context, pass the request to a local model and return a proposed patch.",
        "I kept testing and applying the patch as separate steps. A test can tell me whether a particular behavior still works. Looking at the diff lets me check whether the proposed edit is actually confined to the part of the program I asked about.",
    ),
    "lens": (
        "How much of a file do I need to read?",
        "A compiler error might take up a single line in a log containing thousands of lines. Taking that line out of the file saves space, but it can also remove the name of the function or the earlier message that explains the error.",
        "I built Token Lens to return excerpts with their original line numbers. I can compare the amount of text in the result with the amount in the input and go back to a specific part of the source when I need more context. A shorter result is only useful if I can still answer the question.",
    ),
    "pilot": (
        "What changes after a click?",
        "If I open a menu in a browser, the controls available to me change. A numbered list of buttons that was accurate before I opened the menu can already be out of date by the time I want to click the next button.",
        "I built Screen Pilot to identify the controls on the page, assign numbers to the available actions and return an updated view after each action. It can run in an isolated Chrome session, which lets me continue using the window I am working in.",
    ),
    "capture": (
        "Keeping a pair of recordings together",
        "When I record two sources for a video, I want to bring them into Final Cut as parts of the same edit. Importing the recordings separately leaves me with the same setup work each time I start a new timeline.",
        "Dual Capture inspects the source media and prepares an editable timeline using FCPXML. The timeline refers back to the original recordings. If I need to change where one recording starts or ends, I can make that adjustment in the edit without replacing either source file.",
    ),
    "central": (
        "Why this site looks like my desktop",
        "I kept opening the same set of projects, files and utilities from different places on my Mac. I made Dobi Central so I could search for what I wanted to work on, open it and get back to the files I had used recently.",
        "On this site, I kept the folders, the pixel landscape and the computer from the launcher. I changed what the folders open. For example, I can follow a project back to a concept from one of my classes or start with a skill and see which projects I used it in.",
    ),
    "companion": (
        "Keeping the animation in the same order as the notes",
        "If I am following a row reduction in my notes, I want to see what happens to the corresponding lines at the exact step where I replace a row. It is difficult to make that comparison if the animation starts with a different system or introduces the operations in a different order.",
        "I organized my Manim scenes around the published MATH 1554 sections at Georgia Tech. The first chapter has 42 scenes. I use the same sequence of ideas to go from solving systems of equations to interpreting the columns of a matrix and visualizing a linear transformation.",
    ),
    "physics-ta": (
        "Comparing the prediction with the experiment",
        "In a mechanics lab, a student can predict the position of an object at a given time and then compare it with a measurement. If the two positions differ, I like to go back to how the initial position and velocity were determined. An error in the initial velocity changes the predicted position throughout the experiment.",
        "I work with students in mechanics and electromagnetism labs at Georgia Tech. A large part of teaching a lab is helping someone separate the quantities they measured from the quantities they calculated using a model.",
    ),
    "club": (
        "Giving students a way to discuss their projects",
        "A question about contributing to a project becomes much more specific when a student can sit down with a developer, explain what they have tried and ask where to start. That is the type of interaction I wanted to make more accessible through the club.",
        "As a founder and member of the executive team, I worked with Google engineers on activities involving DevFest and Google Summer of Code. Through IBM TechXchange and DevFest, I helped connect students with more than 20 developers.",
    ),
    "dobi": (
        "What happened at that point in the video?",
        "When I look at the average watch time of a video, I still do not know which part of the edit people watched more than once or where they stopped watching. I need to look at the retention curve and go back to the corresponding moment in the video.",
        "I built Watch Lab to compare the available audience data across edits. I also made Media Desk to place clips, stills and audio on an editable Final Cut timeline. One tool helps me decide which part of the video to look at. The other lets me work on that part of the edit.",
    ),
    "soundings-math": (
        "Two cross sections through the same point",
        "Consider the surface z = x² − y². If I hold y at zero, I get the parabola z = x². If I hold x at zero, I get z = −y². Both curves pass through the origin and have a horizontal tangent there. In one direction the origin is a minimum and in the other it is a maximum.",
        "I made Soundings Math so I could put the surface, the two curves and the explanation in the same scene. Rotating the surface makes it possible to see how each two-dimensional cross section fits into the original problem. The colors and controls on my skill tree come from the Web 2003 style in this editor.",
    ),
    "folding": (
        "How many ways can I get to the same configuration?",
        "I used a lattice to represent the positions of residues in a protein. Once I have a configuration I can identify contacts between residues and use those contacts to estimate the free energy in the model. This gives me a way to compare two configurations.",
        "The sequence of configurations is a separate combinatorial problem. Two paths can have the same endpoint and go through different intermediate configurations. I used a network to visualize a subset of the possible folds. This work received a protein modeling scholarship from the Milwaukee School of Engineering.",
    ),
    "sandia": (
        "Comparing the random numbers themselves",
        "Two simulations can have nearly identical averages even if they use completely different sequences of random numbers. At Sandia I was interested in whether I could reproduce the sequence itself across CPU and GPU clusters.",
        "I kept the inputs and seeds fixed, repeated the simulations and compared the generated values for exact matches. Checking the sequence directly lets me distinguish a change in the random inputs from a difference that appears later in the computation. I also automated six scientific data workflows using Python and Bash.",
    ),
    "shadowboxing": (
        "Encoding the clues as constraints",
        "The five grids in the December puzzle contain 979 cells. If I consider the possible values of each cell independently, I end up examining combinations that would already violate a clue elsewhere in the grid.",
        "I expressed the numerical and spatial rules as constraints in OR-Tools CP-SAT. For example, once a partial placement makes it impossible to satisfy a required total, there is no reason to complete that placement. The solver can use the combination of clues to eliminate choices across the grid.",
    ),
    "bloomberg": (
        "Comparing contracts on the same underlying asset",
        "Two options on the same asset can have different strike prices and expiration dates. I used the Bloomberg Terminal to compare the contracts across an option chain. In order to interpret a difference in price, I needed to keep track of which of those terms I had changed.",
        "I worked with a hedge fund manager and backtested a strategy for a student competition through the Bloomberg Accelerator. I placed third among the Georgia Tech participants.",
    ),
}

# Each worked example is tied to its topic by the stable course and title.
EXAMPLES = {
    "cs1331": {
        "Objects and state": "For example, a button can keep the same label and become disabled after a click. I need the current state of that particular button in order to know if I can use it again.",
        "Encapsulation": "I can ask a recording pair for its two source files without having to repeat the logic for matching the recordings every time I create an edit.",
        "Interfaces": "A checkbox and a push button can both provide an action called click. The part of the program requesting the click can use the same interface for either control.",
        "Polymorphism": "A literal can return its value immediately. An addition has to evaluate its two operands first. I can ask either expression to evaluate itself and let its type determine how.",
        "Composition": "In (2 + 3) × 4, the left operand of the multiplication is itself an expression. I can represent a much larger expression by repeating that relationship.",
    },
    "cs1332": {
        "Syntax trees": "In 2 + 3 × 4, addition is at the root. Its right child is the multiplication. Putting multiplication at the root instead gives (2 + 3) × 4, which changes the result from 14 to 20.",
        "Keyed lookups": "Suppose chunk 12 is on machines A and C. Looking up 12 returns both locations. If A stops responding, the coordinator already knows where to retry the read.",
        "Graph adjacency": "If I connect questions A and B, and then B and C, the neighbors of B are A and C. A and C are two steps apart unless I explicitly add another connection.",
        "Text indexing": "If the same message occurs on lines 12 and 912, returning just the message loses a distinction I may need. Each occurrence needs its own position in the source.",
        "Traversal": "I can evaluate an expression tree by visiting the children before the parent. In a graph of questions I also have to account for cycles, since following a link could take me back to a question I have already visited.",
    },
    "cs2340": {
        "Separation of concerns": "A patch can be generated, inspected and tested while the original file stays unchanged. Applying the patch is a separate operation with a different effect on the project.",
        "Event handling": "Typing changes the list of results in my launcher. Pressing Return opens the selected result. Separating the two events lets me refine a search without opening every partial match.",
        "Adapters": "A recording has properties such as its file location and duration. An adapter can express those properties as a source reference and a time range that an editing program understands.",
        "Feedback loops": "Opening a menu is an action whose result changes the set of possible actions. I read the updated page before deciding which control to use next.",
        "Workflow design": "I need to be able to go from a point on a retention curve to the corresponding point in the edit. That requires keeping the version of the video associated with its data.",
    },
    "cs2110": {
        "Instruction selection": "The expression x + 1 specifies an operation. Depending on the target processor, the constant can sometimes be included in the instruction itself. The target determines which representation is legal.",
        "Shared memory": "If a writer is halfway through a buffer when a reader starts, the reader can see a combination of old and new data. Both processes need an agreement about when the buffer is complete.",
        "Synchronization": "Two readers can hold the lock for chunk A simultaneously. A writer to A has to wait for both readers. A writer to chunk B can acquire a different lock.",
        "Processor parallelism": "A calculation on a large collection of independent inputs can expose a great deal of parallel work. A sequence in which every step needs the previous result has a different scheduling problem.",
        "Data movement": "A pipe gives me a stream to read. A shared buffer gives me a location to read from. With the buffer I also have to communicate which part of the region currently contains valid data.",
    },
    "math2106": {
        "Invariants": "If (2, 1) solves both equations in a system, it also satisfies their sum. To show that the solution set stays fixed, I still have to check that I have introduced no additional solutions.",
        "Contradiction": "Suppose a clue requires three occupied cells. If an assumed placement leaves only two available, any completion would require three cells in two positions. The assumed placement is impossible.",
        "Equivalence": "Replace R₁ with R₁ + 2R₂. Subtracting 2R₂ undoes the operation. The inverse gives me the second direction of the proof.",
        "Case analysis": "For a cell that can be occupied or empty, I can assume each state in turn. If both states lead to a contradiction, the earlier choices already made the puzzle impossible.",
    },
    "cs2051": {
        "Propositions": "Let P mean that a particular cell is occupied. A clue that excludes that cell can then be written as ¬P. Larger rules can use the same proposition several times.",
        "Conjunction": "One placement might satisfy the row clue and a different placement the column clue. I need a single placement in the intersection of those two sets.",
        "Graph paths": "If configurations A and C differ by two legal moves, I can represent one possible path as A → B → C. The intermediate configuration B matters when comparing pathways.",
        "Reachability": "A low-energy configuration may be present in the model but inaccessible from the chosen starting point under the moves I allow. I need to check connectivity before interpreting a path.",
    },
    "math3012": {
        "Enumeration": "On a square lattice I can start with four possible directions. After the first step, at least the direction leading immediately back is unavailable if I disallow repeated positions.",
        "Counting paths": "I can reach the opposite corner of a unit square by moving right then up or up then right. There are two shortest paths and only one destination.",
        "Restricted arrangements": "If a piece can start in four positions before a neighboring piece is placed, the number of remaining choices depends on which of those positions the neighbor covers.",
        "Search space": "Even 30 independent binary choices give 2³⁰ possible assignments. A rule that excludes a partial assignment saves every completion of that assignment.",
    },
    "cs3510": {
        "Information gain": "If all three candidate fault locations predict the same distribution of outcomes, an observation cannot change their relative probabilities. I look for an experiment that separates their predictions.",
        "Nearest neighbors": "If I request the five closest passages, I can compare their identities and their order for the same query. To isolate the search method, I have to keep the document representations fixed.",
        "Pruning": "Suppose a row requires five occupied cells and a partial solution already contains six. No assignment to the remaining cells can reduce that count, so I discard the entire branch.",
        "Ranking": "A reference to a function can appear in dozens of files. When I am trying to understand its implementation, the definition is usually a more useful first result than a call site.",
        "Cost and quality": "Retrieving ten times as much text might include the line I need simply because it includes most of the file. I compare what was recovered with how much material I had to read.",
    },
    "engl1102": {
        "Technical argument": "A flow simulation supports a claim about the modeled hull under specified conditions. A claim about the power used by the physical submersible needs measurements from that prototype.",
        "Visual explanation": "If both equations and both lines change at the same time, it is difficult to follow a row operation. Keeping one line fixed gives the viewer a reference for the other one.",
        "Sequence": "Showing the original attempt before the corrected one lets the viewer identify the exact change. Reversing the order would answer a different question about how the result was obtained.",
        "Audience": "For someone encountering span for the first time, I can start by moving two vectors and showing which points their sum can reach. The notation then describes something the viewer has seen.",
    },
    "ling2100": {
        "Syntax": "The tokens 2, + and 3 can form 2 + 3. Reversing the last two tokens produces 2 3 +, which would require a different grammar.",
        "Semantics": "A function call may have correctly balanced parentheses and still supply a value of the wrong type. Parsing the call and checking whether it makes sense are separate operations.",
        "Paraphrase": "“Can this system be solved?” and “Is the target in the column space?” can refer to precisely the same linear algebra problem even though the wording differs.",
        "Ambiguity": "A question about a kernel could concern a linear transformation or an operating system. The surrounding words determine which group of questions I would want to study with it.",
    },
    "ml2500": {
        "Perspective": "A student may be trying to determine what to learn first. A developer answering the same question may assume familiarity with the tools their team already uses.",
        "Shared vocabulary": "Before using the term displacement, I can ask a student to mark the initial and final positions. That gives us the same two points to refer to in the explanation.",
        "Community norms": "An experienced contributor may know where to ask about an issue and what information to include. For a student making a first contribution, those steps are part of the material to explain.",
        "Communication across groups": "If I ask two students how they measured a time interval, one may have started the timer at release and the other at the first visible motion. Defining the start event resolves the discrepancy.",
    },
    "math1554": {
        "Row reduction": "For x + y = 3 and x − y = 1, adding the equations gives 2x = 4. Substituting x = 2 back into the unchanged equation gives y = 1.",
        "Span and basis": "The vectors (1, 0) and (2, 0) span the horizontal axis. The second vector adds no new direction. Replacing it with (0, 1) gives a basis for the plane.",
        "Vector similarity": "For unit vectors, the dot product equals the cosine of the angle between them. This gives me one way of comparing how closely a passage vector points in the direction of a query.",
        "Tensor contraction": "In Cᵢⱼ = Σₖ AᵢₖBₖⱼ, k is shared and summed out. The remaining indices i and j identify the entries of the result. A tensor network repeats this operation across its connections.",
        "Feature spaces": "If I represent one observation by three measurements, it becomes a point in a three-dimensional space. Comparing observations requires the same measurement in the same coordinate each time.",
    },
    "cs2740": {
        "Representation": "Three possible locations and twenty nonzero changes at each location give 60 candidates. A physical change between two grid values still has to be inferred from this discrete set.",
        "Model evaluation": "For a fixed experiment I can hold the preparation and measurement constant and change only the candidate model. I can then see which observations would separate the candidates.",
        "Numerical reproducibility": "If two runs disagree despite matching inputs and seeds, I can check the generated sequence before examining later numerical operations. This narrows down where the runs diverge.",
        "Factorization": "An m by n matrix represented as an m by r matrix times an r by n matrix uses r(m + n) entries. This saves space only when the chosen rank is small enough.",
    },
    "math2551": {
        "Parametric curves": "For r(t) = (cos t, sin t), differentiating gives (−sin t, cos t). At t = 0 the point is (1, 0) and its velocity points straight up.",
        "Surfaces": "Setting y = 0 in z = x² − y² leaves a parabola in the xz-plane. Repeating this for different values of y gives a family of sections through the surface.",
        "Directional change": "Along y = x the saddle has height zero everywhere. Looking only along that diagonal would miss both the rise along the x-axis and the fall along the y-axis.",
        "Vector fields": "At one instant, a point beside the hull has a local water velocity. A collection of those vectors describes the flow at that instant. Following a moving parcel of water is a separate calculation.",
    },
    "math2552": {
        "Initial conditions": "For constant acceleration, x(t) = x₀ + v₀t + at²/2. Changing x₀ shifts the entire trajectory. Changing v₀ produces a difference that increases with time.",
        "Rate equations": "With a constant net force F on mass m, dv/dt = F/m. Once I know the starting velocity I can integrate this equation to predict the velocity later on.",
        "Coupled dynamics": "In a simple model the thrust changes the velocity of the submersible. Its velocity relative to the water changes the drag, which then changes the net force for the next step.",
        "Numerical time steps": "For example, I can approximate the new position by adding vΔt to the current position. Repeating the calculation with a smaller Δt lets me check how strongly the result depends on the step size.",
    },
    "phys2211": {
        "Kinematics": "A displacement of 0.4 m in 0.2 s gives an average velocity of 2 m/s along that axis. To estimate how velocity changes I need another interval.",
        "Force balance": "If a submersible moves at constant velocity, the net force is zero. Its motors can still be producing thrust to balance the drag exerted by the water.",
        "Momentum": "The direction of the momentum transferred to the water helps explain the direction of the force on the submersible. A force applied over time produces an impulse.",
        "Experimental error": "An initial velocity off by 0.02 m/s gives a position difference of 0.1 m after five seconds if the accelerations agree. A small initial error can explain a visible discrepancy later.",
    },
    "apph1040": {
        "Tissue structure": "Changing a region boundary changes which pixels enter the classifier. I can inspect the boundary on the original image before trying to interpret the output label.",
        "Physiological signals": "The values in an fMRI volume depend on where and when the signal was sampled. I need that spatial and temporal context before comparing observations.",
        "Measurement limits": "A region outlined in an image represents the tissue visible in that section. Features outside the section are absent from the model input and cannot be inspected in that image.",
        "Classification": "Suppose two candidate regions overlap. I first need to decide which pixels belong to each region. Only once a region is specified can I ask what class the model assigns to it.",
    },
    "math3740": {
        "Bayesian updating": "Starting with equally likely candidates, an observation three times as likely under A as under B gives posterior odds of 3 to 1. With only those two candidates, the updated probability of A is 0.75.",
        "Random sampling": "Repeating the same sequence is useful for debugging. To study the variation across independent runs, I also need runs that do not reuse that same sequence.",
        "Run-to-run variance": "If two versions differ by one unit on average, I need to know whether repetitions normally differ by a tenth of a unit or by ten units. The size of the change alone gives me little information.",
        "Backtesting": "At each historical date, a decision has to use only the information available at that point. Using a later price to choose the contract would give the test information unavailable at the time.",
        "Prediction uncertainty": "Two regions can receive the same class label while the model assigns very different scores. A score alone does not establish how often a prediction with that score is correct.",
        "Conditional rates": "In a hypothetical single cohort, 80 of 100 viewers remain at one point and 60 of those 80 remain at the next. The second count is 60% of the original group and 75% of the group at the first point.",
    },
    "ece1100": {
        "Actuation": "A change in the event count has to become a motor command before it can affect motion. The response of the motor and the resistance of the water determine the resulting movement.",
        "Rapid prototyping": "A physical print lets me check whether the parts fit inside the proposed geometry. A favorable flow calculation by itself cannot answer that assembly question.",
        "Hardware selection": "A program that needs more memory than one device provides may need a different job configuration even when that device has enough computing capacity.",
        "Integration testing": "I can check that a controller sends a command and that a motor turns in isolation. I still need to test the assembled system to see how the command affects the motion of the hull.",
    },
    "pubp1142": {
        "Division of labor": "For Q-Scope I worked on the simulation and inference loop. An explicit list of candidate changes and experiments gives the rest of the team a common reference for interpreting a run.",
        "Coordination": "A discussion of open-source contributions can start with a student’s first issue or with the process of reviewing a pull request. Agreeing on that starting point changes how the event is organized.",
        "Shared models": "A dimension in the hull model affects both the shape used in the flow calculation and the space available for the components. A revision needs to reach both parts of the project.",
        "Handoffs": "A table entry has to identify the experiment, the candidate Hamiltonian and which outcome the probability refers to. A number without those labels is easy to interpret incorrectly.",
    },
    "vip2601": {
        "Resource planning": "A job that requests more devices than it can use can sit in the queue longer and reserve hardware another job could use. The request needs to match the work performed by the program.",
        "Repeatable workflows": "A fixed random seed only reproduces one part of a calculation. I also need to keep track of the input, the order of the processing steps and which version of the program ran.",
        "Continuous integration": "A test tied to a build lets me connect a change in output to a specific revision of the program. For a stochastic simulation, the comparison also has to account for ordinary variation.",
        "Experimental controls": "If I change the processor and the input size at the same time, I cannot tell which change accounts for a difference in runtime. I can isolate one factor by keeping the other fixed.",
    },
}

# Use concrete examples in both the alphabetical and network views.
SKILLS = dict(line.split(" | ") for line in """
Accessibility | I use the role, name and state of a control to describe what I can interact with on a page.
Active learning | In Q-Scope the measurements I have already made determine which experiment I run next.
Animation | I keep a point or a line fixed while the rest of the construction changes, so I can follow one step of a calculation.
Backtesting | I reconstruct how a strategy would have behaved using the information available at each historical date.
Bash | I used shell scripts to run successive steps of scientific workflows with a consistent set of inputs.
Batch scheduling | I specify the resources and commands for a job and let the scheduler determine when it can run.
Bayesian inference | I update the probability of each possible fault by comparing its prediction with the observed measurement.
Benchmarking | I use the same input and evaluation rule for the alternatives I am comparing, then examine both the result and the cost of obtaining it.
C | In RelayIPC I used C to manage processes, file descriptors and shared memory.
C++ | I used C++ for compiler passes, concurrent file access and the underlying logic of a mathematical scene editor.
CSS | I use layout rules to keep the folders, titles and controls in Dobi Central aligned at different window sizes.
Combinatorics | In the folding model I can count distinct configurations or count the sequences of moves that lead to them.
Community | Through the Google Developer Club, I helped bring students and developers together to discuss the projects they were working on.
Compilers | I take a source expression through parsing, semantic checks, an intermediate representation and code generation.
Computer vision | I worked with models that locate and classify regions of tissue in digital images.
Concurrency | A reader and a writer can access the same data at different stages of an operation. I use synchronization to control when that access is allowed.
Constraint programming | I describe which assignments satisfy the rules of a puzzle and let the solver eliminate combinations that violate them.
Data visualization | I use geometry to show relationships such as the connections between questions, the possible paths of a fold or the intersection of two equations.
Deep learning | I worked with learned representations of tissue images and functional MRI data.
DenseNet | I used a pretrained DenseNet to assign a class to a region of interest after segmentation.
Docker | I packaged a document processing and retrieval pipeline with the software it needed to run.
Docling | I used Docling to extract text and tables from PDFs before dividing the documents into searchable pieces.
Electromagnetism | I work with students on relating a prediction about an electric or magnetic system to what they measure in the lab.
FAISS | I compared the nearest document vectors returned for a query as part of a retrieval benchmark.
FCPXML | I use references to source media and time ranges to describe an edit that can still be changed in Final Cut.
FFmpeg | I use media tools to inspect recordings before preparing them for an editable timeline.
Fluid dynamics | I studied the flow of water around the proposed geometry of our submersible.
GPU computing | I worked on submitting GPU jobs and comparing numerical behavior across CPU and GPU runs.
Git | The diff gives me a record of exactly which lines a proposed change to a project would affect.
GitLab CI/CD | I integrated regression checks into the build process so the results could be associated with a particular revision.
Interface design | I organize the tools I use by what I want to open and keep recent work accessible from the same window.
JavaScript | I use JavaScript to connect interface controls to the state of the launcher and to mathematical scenes.
Lattice models | I represent the position of each residue by a site on a grid. This makes it possible to compare configurations one move at a time.
Linear algebra | I animate how a system changes under row operations and how the columns of a matrix determine the outputs I can reach.
Linux | I worked with interprocess communication, replicated storage and scheduled jobs on Linux systems.
Local models | I use a model running locally to propose a code change from selected project context.
MATLAB | We used MATLAB to model water flow and analyze the timing of neurological events for the submersible.
Manim | I use a sequence of mathematical objects and transformations to animate the steps in the Georgia Tech linear algebra notes.
Mechanics | In lab I help students relate a measured trajectory to the forces and initial conditions in their model.
Mentoring | I help students turn a general question about a project into a specific problem they can discuss with a developer.
Monte Carlo | I tested the reproducibility of the random sequences that supply inputs to repeated simulations.
Neuroscience | I studied how measurements of brain activity can be represented for use in a computational model.
Numerical modeling | I use a mathematical representation of a physical system to calculate an observable quantity such as a spectrum.
OR-Tools | I used the CP-SAT solver to enforce the numerical and spatial rules of a puzzle across five grids.
Optimization | In Helix I simplify expressions whose values are already known and remove computations whose results are no longer needed, provided their effects are preserved.
Options | I compared contracts across strike prices and expiration dates in the Bloomberg Terminal.
POSIX | I used process creation, pipes, file descriptors and semaphores to coordinate programs in RelayIPC.
Parsing | I convert a sequence of tokens into a tree that records which operands belong to each operation.
Playwright | I control a separate browser session and read the updated page after an interaction.
Prototyping | We went from a simulated hull geometry to a 3D print that we could assemble with the motor and controller.
Python | I use Python for simulations, data processing, animations and the utilities I run on my Mac.
Qdrant | I tested vector retrieval over the document chunks I extracted, using the same searches to compare the backends.
Qiskit | I simulated the outcome probabilities for 98 possible experiments under 60 candidate Hamiltonians.
QuPath | I used paquo to work with QuPath projects from Python and connect image regions to model predictions.
Quantitative finance | I used historical data to evaluate a strategy and compare contracts in an option chain.
Quantum physics | I model how the parameters of a quantum system affect what I can observe in a measurement.
ROS | We used the Robot Operating System to translate the output of our model into changes in motor speed.
Regression testing | I compare a new run with a reference while accounting for the variation that occurs even without a code change.
Retrieval | I start with a query and return a specific piece of a document, a question or a range of source lines.
Search | My search tools connect a result back to the original file, project or question so I can continue working from it.
Simulation | I vary the inputs of a model and compare the predicted outcomes under conditions I can specify and repeat.
Slurm | I wrote scripts that request processor and memory resources and start a program when the requested hardware is available.
Swift | I used Swift for the native Mac interface that brings search, voice input and text recognition into Soundings.
TCP/IP | I use network connections to coordinate file requests and communication between storage nodes.
Teaching | I ask students to compare their prediction with their measurements and identify which assumptions could account for a discrepancy.
Technical events | I worked on activities involving DevFest, IBM TechXchange and Google Summer of Code.
Tensor networks | I represent a large calculation by connecting smaller tensors and summing over the indices they share.
Testing | I check the behavior of a proposed change using examples for which I can specify the expected result or its acceptable variation.
U-Net | I used a pretrained U-Net to locate tissue regions before passing them to a classifier.
Video production | I make gaming videos and use the timing of the footage and audience data to review individual edits.
fMRI | I worked with spatial patterns of measurements associated with changes in blood oxygenation in the brain.
""".strip().splitlines())


# Public project walkthroughs. Illustrative inputs are identified in the text.
ESSAYS = {
    "qscope": (
        "Which quantum experiment should I run next?",
        [
            (
                "Changing a single coupling",
                "I started with a four-qubit transverse-field Ising model. The three nearest-neighbor couplings are initially equal to 1. In the demonstration I change the last coupling by −0.35, bringing it to 0.65. I know which parameter I changed because I set up the simulation. The inference algorithm has to determine it from the measurements.",
            ),
            (
                "Where the 5,880 predictions come from",
                "At each of the three locations I allow 20 nonzero changes between −0.50 and +0.50 in steps of 0.05. This gives me 60 hypotheses. For each one I use Qiskit to calculate the probability of measuring +1 for two initial states, seven evolution times and seven observables. Each of the 98 experiments gives me a row of 60 probabilities.",
            ),
            (
                "Choosing an experiment",
                "Suppose two hypotheses predict exactly the same distribution of outcomes for a given experiment. Repeating that experiment cannot change the odds of one relative to the other. I evaluate the expected decrease in uncertainty over the possible locations and select the experiment that gives the largest decrease. I then use the observed number of +1 results in 128 shots to update the weights of the hypotheses using a binomial likelihood.",
            ),
            (
                "Localizing and calibrating",
                "Once the probability of one location reaches 90%, the question changes. I now want to estimate the magnitude of the change at that location. The default stopping rule requires at least 98% probability for the location and a 90% credible interval for the change no wider than 0.05. A run can also stop after 15 rounds without meeting that target.",
            ),
            (
                "What happens between grid points?",
                "For validation, the hidden changes were −0.275 and +0.275, each halfway between two grid values. The three locations, two signed changes and two seeds gave 12 cases per policy. In the saved benchmark, the adaptive policy reached the target in all 12 cases, the fixed policy in two and the random policy in none. These counts describe that particular set of simulated runs.",
            ),
        ],
    ),
    "atlasfs": (
        "What happens when a file server goes quiet?",
        [
            (
                "Following a single request",
                "Suppose I need to read chunk 12 of a file. Machines A and C have copies of that chunk and machine B holds a different chunk of the same file. A list of machines containing some part of the file would be insufficient. I have to know which machines contain the particular bytes I requested.",
            ),
            (
                "The coordinator",
                "In AtlasFS I use the chunk identifier to look up its replicas. In this example the coordinator can direct the read to A or C. If I add another copy on a fourth machine, the lookup for the same identifier can return an additional location.",
            ),
            (
                "A missed heartbeat",
                "A missed heartbeat tells me that I have not heard from a node in the expected interval. The process may have stopped or the message may have been delayed. I can retry the read against C without first determining which of those occurred. If none of the replicas are reachable, there is no remaining node to serve this read.",
            ),
            (
                "What the lock protects",
                "Now consider a second client writing to chunk 12 while the read is taking place. I use a reader–writer lock for each chunk. Multiple readers can proceed concurrently, while a writer needs exclusive access. A write to chunk 13 uses a different lock.",
            ),
            (
                "The limit of this example",
                "Retrying a read addresses availability. It does not by itself prove that two copies contain the same version after a write. To answer that question I would need to examine how updates are propagated and acknowledged. The three-server example on the homepage isolates the read decision.",
            ),
        ],
    ),
    "zebrafish": (
        "From a swimming fish to a motor command",
        [
            (
                "From a signal to an event",
                "When I was working with neurological data, one of the first things I had to determine was what constituted a peak in the signal. Changing the threshold changes the number of peaks I detect. That decision matters if I am going to use the number of events in a given period of time to control a motor.",
            ),
            (
                "The timing of the events",
                "In our zebrafish project we grouped the synaptic events according to when they occurred and used a Naive Bayes model in MATLAB to describe their timing. One limitation is that the model considers the times at which events occurred. A period with no event is also information, and our representation left those periods out.",
            ),
            (
                "Controlling the motor",
                "We used the number of events in a time interval to vary the motor speed through ROS. Consider two intervals of equal duration. If I detect more events in the second interval, the controller receives a different input even if the individual peaks have similar amplitudes.",
            ),
            (
                "Designing the hull",
                "The same motor command can produce a different motion if the geometry of the submersible changes. We simulated the flow of water around the hull in MATLAB, generated the geometry and 3D printed the design. We used a Raspberry Pi and an Arduino Uno for motor control and an INA219 to measure power.",
            ),
            (
                "Interpreting the result",
                "In our design log we report an average energy consumption of 0.0545 kWh in the closed-loop experiments. To interpret a difference in energy use, I also need to know the duration of the run and the work performed by the submersible. The design log and our paper document the experimental setup.",
            ),
        ],
    ),
    "companion": (
        "A row operation you can see",
        [
            (
                "What changes when I add two rows?",
                "I start with x + y = 3 and x − y = 1. Their graphs intersect at (2, 1). If I add the second equation to the first and replace the first equation with that sum, I get 2x = 4. One of the two lines has become vertical, but the intersection is still (2, 1).",
            ),
            (
                "Following the line as it moves",
                "Instead of adding the entire second row at once, I can add t times the second row. The first equation becomes (1 + t)x + (1 − t)y = 3 + t. At t = 0 I have the original line. At t = 1 I have the vertical line. Substituting (2, 1) gives 3 + t on both sides for every value of t.",
            ),
            (
                "Why I can reverse the operation",
                "So far I have shown that the original solution still works. I also need to show that I did not introduce another solution. Since I kept the second row, I can subtract t times that row from the new first row and recover the original system. Any solution to the new system therefore satisfies the original equations.",
            ),
            (
                "How I organized the scenes",
                "I wanted to be able to go from a section of the Georgia Tech notes directly to the corresponding animation. The 42 Chapter 1 scenes follow the published section numbers, including the jump from 1.5 to 1.7. I kept that numbering so that a student can use the notes and the animations side by side.",
            ),
        ],
    ),
    "helix": (
        "What a compiler can simplify before a program runs",
        [
            (
                "How I represent the expression",
                "Consider x = 2 + 3 × 4 followed by y = x + 1. The parser has to record that 3 and 4 are the operands of the multiplication. The multiplication is the right child of the addition. Grouping the addition first would give me 20 in place of 14.",
            ),
            (
                "Folding the constants",
                "After checking the program I work with an intermediate representation. The multiplication has two known inputs, so I can replace it with 12. Both inputs to the addition are now known as well. Evaluating that operation gives x = 14.",
            ),
            (
                "Propagating a value",
                "The second statement still refers to x. If every possible path to that statement gives x the value 14, I can make the substitution y = 14 + 1 and fold the result to 15. If another path could assign a different value to x, I would have to keep the dependency.",
            ),
            (
                "Removing an unused computation",
                "After the substitution, the assignment to x may have no remaining uses. I can remove it if evaluating it has no other observable effect. For example, an unused return value would be insufficient reason to remove a function call that writes to a file.",
            ),
        ],
    ),
    "soundings": (
        "How I connect two study questions",
        [
            (
                "Two versions of the same problem",
                "Suppose the columns of A are (1, 0) and (2, 0). I ask if Ax = b has a solution when b = (0, 1). Later, while studying span, I ask if I can write (0, 1) as a linear combination of those two columns.",
            ),
            (
                "Writing out the product",
                "For coefficients s and t, the combination is (s + 2t, 0). There is no choice of s and t that gives a second coordinate of 1. I have answered both questions with the same calculation.",
            ),
            (
                "Going back through my notes",
                "That is the connection I want to see in Soundings. I can start with the question about a system of equations, look at the questions around it in the graph and practice the one about span. A useful check is whether I can explain the connection myself. Sharing a few words is a poor test of whether two questions require the same reasoning.",
            ),
        ],
    ),
    "radar": (
        "When does a simulation result count as a regression?",
        [
            (
                "Running the original version twice",
                "Before comparing two versions of a simulation, I want to know how much the results vary when I leave the code alone. If the simulation contains a random component, repeating the run gives me a way to estimate that variation.",
            ),
            (
                "An illustrative comparison",
                "Suppose three runs of one version give 99, 100 and 101, while the next version gives 100, 101 and 102. The sample means differ by one. With three observations per version and overlapping values, I would need more information before attributing that difference to the code. These numbers are an example I made up to illustrate the comparison.",
            ),
            (
                "Separating the checks",
                "At GTRI I integrated numerical checks into the build process and automated performance testing. I keep the two questions separate because a computation can produce consistent results while taking longer to complete. For either comparison I need to know which inputs and run conditions were held fixed.",
            ),
        ],
    ),
    "folding": (
        "Counting folds and counting paths",
        [
            (
                "A smaller version of the problem",
                "Imagine a chain occupying sites on a square lattice. At each step I extend the chain to a neighboring site, excluding any site I have already occupied. Even before introducing an energy function, the earlier placements limit the choices I have left.",
            ),
            (
                "What do I count?",
                "A configuration describes where the residues are. A pathway describes a sequence of changes between configurations. If I can go from A to D through B or through C, I have two pathways with the same endpoints. Counting the final configurations alone loses that distinction.",
            ),
            (
                "Adding the energy model",
                "I use contacts between residues to estimate free energy in the lattice model. Two paths to a common endpoint can go through configurations with different energies. The network in my notebook shows a subset of the possible structures, so an absent connection in that view is insufficient evidence that a transition is impossible.",
            ),
        ],
    ),
}


# One reason, shown at both ends of every dashed link in the network.
CONNECTIONS = """
qscope spectroscopy | A change in a model parameter can affect which measurement distinguishes two systems.
qscope sandia | Repeating a simulation with paired seeds helps isolate a difference between two policies.
qscope radar | For a stochastic result, I have to separate a change in the model from variation between measurements.
radar sandia | I can compare random inputs directly or compare the distribution of simulation outputs.
radar makerspace | A performance comparison depends on keeping the workload and hardware allocation consistent.
radar physics-ta | Repeating a measurement gives me a way to estimate how much a result varies.
zebrafish physics-ta | Balancing thrust and drag gives a physical explanation for constant velocity.
zebrafish soundings-math | A vector field describes the water velocity around a surface.
zebrafish folding | Both models simplify the geometry of a biological system to study its behavior.
atlasfs relayipc | A reader needs to know when a writer has finished updating a shared resource.
atlasfs makerspace | The coordinator locates copies of a chunk. A scheduler locates available computing resources.
helix shadowboxing | I can eliminate a computation or a candidate placement once I establish why it cannot affect the result.
helix soundings | An expression tree and a network of questions require different rules for visiting connected nodes.
makerspace sandia | Both projects involve running the same calculation under specified CPU and GPU conditions.
ibm soundings | I use similarity to retrieve a passage or a question even when the wording changes.
ibm lens | A search result needs enough of the original document to make the match useful.
emory rahnev | In both cases I need to understand what is measured at a location in an image before interpreting a model output.
soundings soundings-math | I use one tool to find related questions and the other to illustrate a mathematical relationship.
lens relay | Selecting the relevant source lines determines which context is available when proposing an edit.
lens soundings | Each search result points back to the original passage or question.
pilot relay | Inspecting the result of one action gives me the context for deciding what to do next.
pilot central | I use the current view to determine which controls or search results are available.
capture dobi | A pair of recordings becomes the starting point for an editable Final Cut timeline.
central lens | The launcher locates a file and the excerpt tool locates a passage inside it.
central soundings-math | The folder artwork and the mathematical editor’s controls both influenced the design of this site.
companion physics-ta | I compare a mathematical prediction with something a student can follow visually.
companion soundings-math | A moving line and a cross section of a surface both let me vary one parameter at a time.
companion soundings | Solving a linear system and asking about column span are two ways of framing the same question.
companion dobi | The order in which I show a calculation or an edit determines what the viewer can follow.
club physics-ta | I start by asking what someone has tried and where they need help.
folding spectroscopy | The geometry of a molecule affects the quantity I am trying to predict.
folding shadowboxing | An early placement restricts the choices available on the remaining grid.
bloomberg sandia | Reproducing a numerical comparison requires a record of exactly which inputs were used.
""".strip().splitlines()
