"""Python 3.9+ | python audit.py --test | python audit.py [reviews.csv]
The gold label comes from a curated topic map, independent of the reviewer's
label. Missing hits are distinct from unrelated text. These generated inputs
exercise the scoring code. They are not observations of a retrieval model.
"""
import argparse, csv, io, json, unittest, random
from pathlib import Path
LABELS = ('direct','related','unrelated','missing')
# Topic, related prerequisite, distractor. Only these candidates are adjudicated.
MAP = [
 ('Find eigenvectors','Solve a null space','Evaluate a determinant'),
 ('Fit a least squares line','Compute a projection','Test invertibility'),
 ('Construct an orthonormal basis','Remove a projection','Calculate a matrix trace'),
 ('Diagonalize a matrix','Find eigenvectors','Fit a least squares line'),
 ('Compute a projection','Evaluate a dot product','Find an inverse'),
 ('Find a basis for the kernel','Locate free variables','Compute a projection'),
 ('Apply the spectral theorem','Check symmetry','Find a left inverse'),
 ('Solve a linear system','Identify pivot columns','Measure a matrix norm'),
 ('Test invertibility','Evaluate a determinant','Plot a regression line'),
 ('Find a change of basis','Compute coordinates','Apply the spectral theorem'),
 ('Calculate a matrix trace','Identify diagonal entries','Solve normal equations'),
 ('Find a column space basis','Identify pivot columns','Evaluate a dot product')]
PROMPTS=('Worked example','Practice problem','Explain the method')

def example():
    data=[]
    r=random.Random(142)
    for i,(target,related,other) in enumerate(MAP):
        for n,prompt in enumerate(PROMPTS):
            for answer,gold in zip((target,related,other,''),LABELS):
                review=gold if r.random()>.16 else r.choice([l for l in LABELS if l!=gold])
                data.append([str(len(data)+1),prompt+' • '+target,answer,gold,review])
    r.shuffle(data)
    for i,row in enumerate(data): row[0]=f'R{i+1:03d}'
    return data

def audit(data):
    seen=set()
    matrix=[[0]*4 for i in LABELS]
    errors=[]
    for row in data:
        if not isinstance(row,(list,tuple)) or len(row)!=5 or not all(isinstance(v,str) and v==v.strip() for v in row):
            raise ValueError('Expected five trimmed text fields')
        rid,q,hit,gold,label=row
        if not rid or rid in seen or not q: raise ValueError('Missing query or invalid ID')
        if gold not in LABELS or label not in LABELS: raise ValueError('Unknown label')
        if (hit=='')!=(gold=='missing'): raise ValueError('Inconsistent reference label')
        seen.add(rid)
        matrix[LABELS.index(gold)][LABELS.index(label)]+=1
        if label!=gold: errors.append(rid)
    if not seen: raise ValueError('Empty sample')
    def ratio(x,y):return x/y if y else 0
    scores={}
    for i,key in enumerate(LABELS):
        tp=matrix[i][i]
        actual=sum(matrix[i])
        assigned=sum(row[i] for row in matrix)
        scores[key]=dict(n=actual,precision=ratio(tp,assigned),recall=ratio(tp,actual),f1=ratio(2*tp,actual+assigned))
    return dict(labels=LABELS,matrix=matrix,classes=scores,review=errors,
                agreement=1-len(errors)/len(seen),macro_f1=sum(c['f1'] for c in scores.values())/4)

FIELDS=['id','query','candidate','gold','review']
def read(f):
    rows=csv.reader(f)
    if next(rows,[])!=FIELDS:raise ValueError('Expected '+','.join(FIELDS))
    return list(rows)

class Checks(unittest.TestCase):
    base=['1','Diagonalize','Eigenvectors','related','direct']
    def bad(self,*rows):
        with self.assertRaises(ValueError):audit(rows)
    def test_duplicate(self):self.bad(self.base,self.base)
    def test_empty(self):self.bad()
    def test_blank_id(self):self.bad(['']+self.base[1:])
    def test_label(self):self.bad(self.base[:-1]+['arbitrary'])
    def test_reference(self):self.bad(self.base[:3]+['other','missing'])
    def test_missing(self):self.bad(['a','q','','related','related'])
    def test_hit(self):self.bad(['a','q','text','missing','direct'])
    def test_shape(self):self.bad(self.base[:3])
    def test_types(self):self.bad([1]+self.base[1:])
    def test_whitespace(self):self.bad([' 1']+self.base[1:])
    def test_blank_query(self):self.bad(['1','']+self.base[2:])
    def test_header(self):self.assertRaises(ValueError,read,io.StringIO('id,topic'))
    def test_matrix(self):self.assertEqual(audit([self.base])['matrix'][1][0],1)
    def test_balance(self):self.assertEqual([sum(r) for r in audit(example())['matrix']],[36]*4)
    def test_unrelated(self):self.assertEqual(audit([['a','q','text','unrelated','related']])['review'],['a'])
    def test_perfect(self):self.assertEqual(audit([r[:4]+[r[3]] for r in example()])['macro_f1'],1)
    def test_zero(self):self.assertEqual(audit([self.base])['macro_f1'],0)
    def test_recall(self):
        a=audit([self.base,['2','q','text','related','related']])['classes']['related']
        self.assertEqual((a['recall'],a['precision'],a['f1']),(.5,1,2/3))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--test',action='store_true')
    p.add_argument('csv',nargs='?',type=Path)
    args=p.parse_args()
    if args.test:unittest.main(argv=['audit.py'])
    if args.csv:
        with args.csv.open(encoding='utf-8-sig',newline='') as f:rows=read(f)
    else:rows=example()
    print(json.dumps(audit(rows),indent=2))
